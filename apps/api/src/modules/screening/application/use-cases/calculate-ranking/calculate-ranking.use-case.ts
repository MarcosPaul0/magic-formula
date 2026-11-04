import {
  type Clock,
  type DomainEventPublisher,
  err,
  type LocalDate,
  ok,
  type Result,
  type UnitOfWork,
} from '@mf/shared-kernel';

import { AsOfInFutureError } from '../../../domain/errors/as-of-in-future.error.js';
import { NoQuotesError } from '../../../domain/errors/no-quotes.error.js';
import { RankedCompany } from '../../../domain/model/ranked-company.entity.js';
import {
  RankingSnapshot,
  type RankingSnapshotContent,
} from '../../../domain/model/ranking-snapshot.aggregate.js';
import type { RankingSnapshotRepository } from '../../../domain/repositories/ranking-snapshot.repository.js';
import type { ScreeningParametersRepository } from '../../../domain/repositories/screening-parameters.repository.js';
import { CalculationMemoryFactory } from '../../../domain/services/calculation-memory.factory.js';
import { MagicFormulaRanker } from '../../../domain/services/magic-formula.ranker.js';
import { RankingContentSerializer } from '../../../domain/services/ranking-content.serializer.js';
import { AlgorithmVersion } from '../../../domain/value-objects/algorithm-version.vo.js';
import type { ScreeningParameters } from '../../../domain/value-objects/screening-parameters.vo.js';
import type { EligibleCompany } from '../../../domain/value-objects/universe-listing.vo.js';
import type { ContentHasher } from '../../ports/content-hasher.port.js';
import type { FundamentalsProvider } from '../../ports/fundamentals-provider.port.js';
import type { IdGenerator } from '../../ports/id-generator.port.js';
import type { ScreeningLogger } from '../../ports/screening-logger.port.js';
import type { Stopwatch } from '../../ports/stopwatch.port.js';
import { UniverseListingService } from '../../services/universe-listing.service.js';
import type { CalculateRankingCommand } from './calculate-ranking.command.js';

export interface CalculateRankingDependencies {
  readonly fundamentals: FundamentalsProvider;
  readonly parameters: ScreeningParametersRepository;
  readonly snapshots: RankingSnapshotRepository;
  readonly hasher: ContentHasher;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  readonly unitOfWork: UnitOfWork;
  readonly events: DomainEventPublisher;
  readonly logger: ScreeningLogger;
  readonly stopwatch: Stopwatch;
}

export interface CalculatedRanking {
  readonly snapshotId: string;
  /** SNP-05: já existia snapshot com a mesma data-base e o mesmo hash de conteúdo. */
  readonly isReused: boolean;
}

/** 03 §3: as elegíveis na ordem da Fórmula Mágica, cada uma com a sua memória de cálculo. */
function rankedCompaniesOf(
  eligible: readonly EligibleCompany[],
  parameters: ScreeningParameters,
): readonly RankedCompany[] {
  return MagicFormulaRanker.rank(eligible).map((row) =>
    RankedCompany.of({
      ticker: row.ticker,
      cnpj: row.cnpj,
      name: row.name,
      sector: row.sector,
      returnOnCapital: row.returnOnCapital,
      earningsYield: row.earningsYield,
      positions: row.positions,
      marketCap: row.marketCap,
      liquidity: row.liquidity,
      markers: row.rankingMarkers,
      isTopRanked: row.isTopRanked,
      memory: CalculationMemoryFactory.build({
        company: row,
        positions: row.positions,
        settings: parameters,
      }),
    }),
  );
}

/** RF-RNK-03: calcula o ranking de uma data-base e o guarda num snapshot imutável. */
export class CalculateRankingUseCase {
  private readonly universe: UniverseListingService;

  constructor(private readonly dependencies: CalculateRankingDependencies) {
    this.universe = new UniverseListingService(dependencies.fundamentals);
  }

  async execute(
    command: CalculateRankingCommand,
  ): Promise<Result<CalculatedRanking, AsOfInFutureError | NoQuotesError>> {
    const asOf = await this.resolveAsOf(command.asOf);
    if (!asOf.ok) return asOf;

    const elapsedMs = this.dependencies.stopwatch.start();
    const content = await this.contentAsOf(asOf.value);
    const contentHash = this.dependencies.hasher.hash(RankingContentSerializer.serialize(content));
    const { snapshot, isReused } = await this.dependencies.unitOfWork.run(() =>
      this.findOrCreate(content, contentHash),
    );
    await this.dependencies.events.publishAll(snapshot.pullEvents());
    this.dependencies.logger.rankingCalculated({
      asOf: snapshot.asOf.toString(),
      snapshotId: snapshot.id,
      universeSize: snapshot.universeSize,
      durationMs: elapsedMs(),
      isReused,
    });
    return ok({ snapshotId: snapshot.id, isReused });
  }

  /** SNP-08, SNP-09, SNP-10: as mesmas regras de data-base da tela do universo. */
  private async resolveAsOf(
    requested: LocalDate | undefined,
  ): Promise<Result<LocalDate, AsOfInFutureError | NoQuotesError>> {
    const today = this.dependencies.clock.today();
    if (requested?.isAfter(today)) return err(new AsOfInFutureError(requested, today));
    const lastSession = await this.dependencies.fundamentals.lastSessionAsOf(requested ?? today);
    if (!lastSession) return err(new NoQuotesError(requested ?? today));
    return ok(requested ?? lastSession);
  }

  private async contentAsOf(asOf: LocalDate): Promise<RankingSnapshotContent> {
    const parameters = await this.dependencies.parameters.load();
    const listing = await this.universe.listingAsOf(asOf, parameters);
    return {
      asOf,
      parameters,
      algorithmVersion: AlgorithmVersion.current(),
      companies: rankedCompaniesOf(listing.eligible, parameters),
    };
  }

  private async findOrCreate(
    content: RankingSnapshotContent,
    contentHash: string,
  ): Promise<{ readonly snapshot: RankingSnapshot; readonly isReused: boolean }> {
    const { snapshots, ids, clock } = this.dependencies;
    const existing = await snapshots.findByAsOfAndContentHash(content.asOf, contentHash);
    if (existing) return { snapshot: existing, isReused: true };
    const created = RankingSnapshot.create({
      ...content,
      id: ids.next(),
      contentHash,
      createdAt: clock.now(),
    });
    // O ranker sempre devolve posições 1..n e um ticker por empresa: falhar aqui é bug.
    if (!created.ok) throw created.error;
    const stored = await snapshots.save(created.value);
    return { snapshot: stored, isReused: stored.id !== created.value.id };
  }
}
