import type { LocalDate } from '@mf/shared-kernel';

import { UniverseCandidateFactory } from '../../domain/services/universe-candidate.factory.js';
import { UniverseFilter } from '../../domain/services/universe-filter/universe.filter.js';
import type { ScreeningParameters } from '../../domain/value-objects/screening-parameters.vo.js';
import type { UniverseListing } from '../../domain/value-objects/universe-listing.vo.js';
import type {
  FundamentalsProvider,
  FundamentalsQuery,
} from '../ports/fundamentals-provider.port.js';

function fundamentalsQuery(asOf: LocalDate, parameters: ScreeningParameters): FundamentalsQuery {
  return {
    asOf,
    liquidityWindowSessions: parameters.liquidityWindowSessions,
    // PIT-05: um pregão a mais distingue o atraso máximo de quem passou dele.
    lookbackSessions: parameters.maxSessionsWithoutTrade + 1,
    maxSessionsWithoutTrade: parameters.maxSessionsWithoutTrade,
  };
}

/**
 * RF-UNI-04: universo de uma data-base, o mesmo para a tela do universo e para o ranking.
 * SNP-14: o point-in-time vem do provedor, que só recebe a data-base.
 */
export class UniverseListingService {
  constructor(private readonly fundamentals: FundamentalsProvider) {}

  async listingAsOf(asOf: LocalDate, parameters: ScreeningParameters): Promise<UniverseListing> {
    const companies = await this.fundamentals.fundamentalsAsOf(fundamentalsQuery(asOf, parameters));
    const settings = { parameters, asOf };
    return UniverseFilter.apply(
      companies.map((company) => UniverseCandidateFactory.build(company, settings)),
      settings,
    );
  }
}
