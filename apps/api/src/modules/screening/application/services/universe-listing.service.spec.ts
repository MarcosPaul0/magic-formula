import { describe, expect, it } from 'vitest';

import { aCompanyFacts } from '../../../../../test/builders/company-facts.builder.js';
import { localDate } from '../../../../../test/builders/dates.js';
import { aScreeningParameters } from '../../../../../test/builders/screening-parameters.builder.js';
import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import { aTickerFacts } from '../../../../../test/builders/universe-candidate.builder.js';
import { FakeFundamentalsProvider } from '../../../../../test/fakes/fake-fundamentals.provider.js';
import { UniverseListingService } from './universe-listing.service.js';

const AS_OF = localDate('2026-10-30');
const WEG = aCompanyFacts({ tickers: [aTickerFacts({ lastClose: decimal('10000000') })] });
const DELISTED = aCompanyFacts({
  cnpj: '22222222000122',
  name: 'Alfa Cancelada SA',
  status: 'CANCELADA',
  statement: undefined,
});

describe('RF-UNI-04 UniverseListingService', () => {
  it('SNP-14 asks the fundamentals provider for data as of the requested date only', async () => {
    const fundamentals = new FakeFundamentalsProvider([WEG], AS_OF);
    const service = new UniverseListingService(fundamentals);

    await service.listingAsOf(AS_OF, aScreeningParameters());

    expect(fundamentals.queries.map(({ asOf }) => asOf.toString())).toEqual(['2026-10-30']);
  });

  it('builds the query windows from the given parameters', async () => {
    const fundamentals = new FakeFundamentalsProvider([WEG], AS_OF);
    const service = new UniverseListingService(fundamentals);

    await service.listingAsOf(
      AS_OF,
      aScreeningParameters({ liquidityWindowSessions: 21, maxSessionsWithoutTrade: 3 }),
    );

    expect(fundamentals.queries[0]).toEqual({
      asOf: AS_OF,
      liquidityWindowSessions: 21,
      lookbackSessions: 4,
      maxSessionsWithoutTrade: 3,
    });
  });

  it('splits the companies into eligible and excluded with the given parameters', async () => {
    const service = new UniverseListingService(
      new FakeFundamentalsProvider([WEG, DELISTED], AS_OF),
    );

    const listing = await service.listingAsOf(AS_OF, aScreeningParameters());

    expect(listing.eligible.map(({ ticker }) => ticker)).toEqual(['WEGE3']);
    expect(listing.excluded.map(({ name, reason }) => ({ name, reason }))).toEqual([
      { name: 'Alfa Cancelada SA', reason: 'nao_listada' },
    ]);
  });
});
