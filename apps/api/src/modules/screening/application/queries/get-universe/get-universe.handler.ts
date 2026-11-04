import { type Clock, err, ok, type Result } from '@mf/shared-kernel';

import { AsOfInFutureError } from '../../../domain/errors/as-of-in-future.error.js';
import { NoQuotesError } from '../../../domain/errors/no-quotes.error.js';
import type { ScreeningParametersRepository } from '../../../domain/repositories/screening-parameters.repository.js';
import {
  EXCLUSION_REASON_TEXTS,
  EXCLUSION_REASONS,
} from '../../../domain/value-objects/exclusion-reason.vo.js';
import type {
  EligibleCompany,
  ExcludedCompany,
} from '../../../domain/value-objects/universe-listing.vo.js';
import type { FundamentalsProvider } from '../../ports/fundamentals-provider.port.js';
import type { ScreeningLogger } from '../../ports/screening-logger.port.js';
import type { Stopwatch } from '../../ports/stopwatch.port.js';
import type {
  EligibleCompanyReadModel,
  ExcludedCompanyReadModel,
  UniverseReadModel,
} from '../../read-models/universe.read-model.js';
import { UniverseListingService } from '../../services/universe-listing.service.js';
import type { GetUniverseQuery } from './get-universe.query.js';

export interface GetUniverseDependencies {
  readonly fundamentals: FundamentalsProvider;
  readonly parameters: ScreeningParametersRepository;
  readonly clock: Clock;
  readonly logger: ScreeningLogger;
  readonly stopwatch: Stopwatch;
}

function toEligibleReadModel(company: EligibleCompany): EligibleCompanyReadModel {
  return {
    cnpj: company.cnpj,
    name: company.name,
    ticker: company.ticker,
    sector: company.sector,
    markers: company.markers,
    isPurchaseBlocked: company.isPurchaseBlocked,
    daysSinceResults: company.daysSinceResults,
    netWorkingCapital: company.netWorkingCapital.toString(),
    tangibleCapital: company.tangibleCapital.toString(),
    netDebt: company.netDebt.toString(),
    enterpriseValue: company.enterpriseValue.toString(),
    ebitTtm: company.ebitTtm.toString(),
    marketCap: company.marketCap.toString(),
    liquidity: company.liquidity.toString(),
    returnOnCapital: company.returnOnCapital.toString(),
    earningsYield: company.earningsYield.toString(),
  };
}

function toExcludedReadModel(company: ExcludedCompany): ExcludedCompanyReadModel {
  return {
    cnpj: company.cnpj,
    name: company.name,
    ticker: company.ticker,
    reasonCode: company.reason,
    reasonText: company.reasonText,
    evidence: company.evidence,
  };
}

/** RF-UNI-04: calculado a cada leitura; os snapshots só chegam na E3. */
export class GetUniverseHandler {
  private readonly universe: UniverseListingService;

  constructor(private readonly dependencies: GetUniverseDependencies) {
    this.universe = new UniverseListingService(dependencies.fundamentals);
  }

  async execute(
    query: GetUniverseQuery,
  ): Promise<Result<UniverseReadModel, AsOfInFutureError | NoQuotesError>> {
    const { clock, fundamentals, logger, parameters, stopwatch } = this.dependencies;
    const today = clock.today();
    if (query.asOf?.isAfter(today)) return err(new AsOfInFutureError(query.asOf, today));
    const lastSession = await fundamentals.lastSessionAsOf(query.asOf ?? today);
    if (!lastSession) return err(new NoQuotesError(query.asOf ?? today));

    const elapsedMs = stopwatch.start();
    const asOf = query.asOf ?? lastSession;
    const listing = await this.universe.listingAsOf(asOf, await parameters.load());
    logger.universeCalculated({
      asOf: asOf.toString(),
      eligibleCount: listing.eligible.length,
      excludedCount: listing.excluded.length,
      durationMs: elapsedMs(),
    });
    return ok({
      asOf: asOf.toString(),
      eligible: listing.eligible.map(toEligibleReadModel),
      excluded: listing.excluded.map(toExcludedReadModel),
      reasons: EXCLUSION_REASONS.map((code) => ({ code, text: EXCLUSION_REASON_TEXTS[code] })),
    });
  }
}
