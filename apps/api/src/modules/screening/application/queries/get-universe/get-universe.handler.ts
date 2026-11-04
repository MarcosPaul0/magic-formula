import { type Clock, err, type LocalDate, ok, type Result } from '@mf/shared-kernel';

import { AsOfInFutureError } from '../../../domain/errors/as-of-in-future.error.js';
import { NoQuotesError } from '../../../domain/errors/no-quotes.error.js';
import type { ScreeningParametersRepository } from '../../../domain/repositories/screening-parameters.repository.js';
import { UniverseCandidateFactory } from '../../../domain/services/universe-candidate.factory.js';
import { UniverseFilter } from '../../../domain/services/universe-filter/universe.filter.js';
import {
  EXCLUSION_REASON_TEXTS,
  EXCLUSION_REASONS,
} from '../../../domain/value-objects/exclusion-reason.vo.js';
import type { ScreeningParameters } from '../../../domain/value-objects/screening-parameters.vo.js';
import type {
  EligibleCompany,
  ExcludedCompany,
  UniverseListing,
} from '../../../domain/value-objects/universe-listing.vo.js';
import type { FundamentalsProvider } from '../../ports/fundamentals-provider.port.js';
import type { ScreeningLogger } from '../../ports/screening-logger.port.js';
import type { Stopwatch } from '../../ports/stopwatch.port.js';
import type {
  EligibleCompanyReadModel,
  ExcludedCompanyReadModel,
  UniverseReadModel,
} from '../../read-models/universe.read-model.js';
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
  constructor(private readonly dependencies: GetUniverseDependencies) {}

  async execute(
    query: GetUniverseQuery,
  ): Promise<Result<UniverseReadModel, AsOfInFutureError | NoQuotesError>> {
    const { clock, fundamentals, logger, stopwatch } = this.dependencies;
    const today = clock.today();
    if (query.asOf?.isAfter(today)) return err(new AsOfInFutureError(query.asOf, today));
    const lastSession = await fundamentals.lastSessionAsOf(query.asOf ?? today);
    if (!lastSession) return err(new NoQuotesError(query.asOf ?? today));

    const elapsedMs = stopwatch.start();
    const asOf = query.asOf ?? lastSession;
    const listing = await this.listingAsOf(asOf);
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

  private async listingAsOf(asOf: LocalDate): Promise<UniverseListing> {
    const parameters = await this.dependencies.parameters.load();
    const companies = await this.dependencies.fundamentals.fundamentalsAsOf(
      this.fundamentalsQuery(asOf, parameters),
    );
    const settings = { parameters, asOf };
    return UniverseFilter.apply(
      companies.map((company) => UniverseCandidateFactory.build(company, settings)),
      settings,
    );
  }

  private fundamentalsQuery(asOf: LocalDate, parameters: ScreeningParameters) {
    return {
      asOf,
      liquidityWindowSessions: parameters.liquidityWindowSessions,
      // PIT-05: um pregão a mais distingue o atraso máximo de quem passou dele.
      lookbackSessions: parameters.maxSessionsWithoutTrade + 1,
      maxSessionsWithoutTrade: parameters.maxSessionsWithoutTrade,
    };
  }
}
