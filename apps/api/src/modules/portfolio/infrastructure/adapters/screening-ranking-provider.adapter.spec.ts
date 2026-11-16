import { describe, expect, it } from 'vitest';

import { err, ok, type Result } from '@mf/shared-kernel';

import { localDate } from '../../../../../test/builders/dates.js';
import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import { NoQuotesError, type PublicRanking } from '../../../screening/index.js';
import { ScreeningRankingProviderAdapter } from './screening-ranking-provider.adapter.js';

/** Ranking como a `ScreeningFacade` devolve: fora de ordem, com e sem preço e com marcações. */
const PUBLIC_RANKING: PublicRanking = {
  snapshotId: 'snapshot-1',
  asOf: '2026-10-30',
  blockRecentResults: true,
  companies: [
    {
      ticker: 'BETA3',
      cnpj: '00000002000191',
      name: 'Beta SA',
      finalPosition: 2,
      markers: ['resultado_recente', 'preco_estimado'],
      price: '31.05',
      priceDate: '2026-10-29',
    },
    {
      ticker: 'ALFA3',
      cnpj: '00000001000191',
      name: 'Alfa SA',
      finalPosition: 1,
      markers: [],
      price: '20.123456789012345678',
      priceDate: '2026-10-30',
    },
    {
      ticker: 'GAMA3',
      cnpj: '00000003000191',
      name: 'Gama SA',
      finalPosition: 3,
      markers: ['ebit_negativo'],
    },
  ],
};

/** Facade de mentira com a forma dos métodos da `ScreeningFacade`, sem Nest. */
function aStubFacade(answer: Result<PublicRanking, NoQuotesError>) {
  const requested: string[] = [];
  return {
    requested,
    rankingOnOrBefore(date: string): Promise<Result<PublicRanking, NoQuotesError>> {
      requested.push(date);
      return Promise.resolve(answer);
    },
    rankingOf(snapshotId: string): Promise<PublicRanking | undefined> {
      requested.push(snapshotId);
      return Promise.resolve(answer.ok ? answer.value : undefined);
    },
  };
}

describe('RF-CAR-03 ScreeningRankingProviderAdapter', () => {
  it('REC-01 asks the facade for the date and translates the ranking in final position order', async () => {
    const facade = aStubFacade(ok(PUBLIC_RANKING));
    const adapter = new ScreeningRankingProviderAdapter(facade);

    const result = await adapter.rankingOnOrBefore(localDate('2026-11-01'));

    if (!result.ok) throw result.error;
    expect(facade.requested).toEqual(['2026-11-01']);
    expect(result.value.snapshotId).toBe('snapshot-1');
    expect(result.value.asOf).toEqual(localDate('2026-10-30'));
    expect(result.value.blockRecentResults).toBe(true);
    expect(result.value.rows.map((row) => row.ticker)).toEqual(['ALFA3', 'BETA3', 'GAMA3']);
  });

  it('REC-06 translates price and price session into a decimal quote and a date', async () => {
    const adapter = new ScreeningRankingProviderAdapter(aStubFacade(ok(PUBLIC_RANKING)));

    const result = await adapter.rankingOnOrBefore(localDate('2026-11-01'));

    if (!result.ok) throw result.error;
    expect(result.value.findByTicker('ALFA3')?.quote).toEqual({
      price: decimal('20.123456789012345678'),
      date: localDate('2026-10-30'),
    });
    expect(result.value.findByTicker('BETA3')?.quote?.date).toEqual(localDate('2026-10-29'));
    expect(result.value.findByTicker('GAMA3')?.quote).toBeUndefined();
  });

  it('REC-02 translates the ebit_negativo and resultado_recente markers into flags', async () => {
    const adapter = new ScreeningRankingProviderAdapter(aStubFacade(ok(PUBLIC_RANKING)));

    const result = await adapter.rankingOnOrBefore(localDate('2026-11-01'));

    if (!result.ok) throw result.error;
    expect(
      result.value.rows.map(({ ticker, hasNegativeEbit, hasRecentResults }) => ({
        ticker,
        hasNegativeEbit,
        hasRecentResults,
      })),
    ).toEqual([
      { ticker: 'ALFA3', hasNegativeEbit: false, hasRecentResults: false },
      { ticker: 'BETA3', hasNegativeEbit: false, hasRecentResults: true },
      { ticker: 'GAMA3', hasNegativeEbit: true, hasRecentResults: false },
    ]);
  });

  it('REC-10 turns the screening no-quotes error into the portfolio one', async () => {
    const date = localDate('2026-11-01');
    const adapter = new ScreeningRankingProviderAdapter(aStubFacade(err(new NoQuotesError(date))));

    const result = await adapter.rankingOnOrBefore(date);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('PORTFOLIO_NO_QUOTES');
    expect(result.error.message).toBe('Importe as cotações da B3 antes de gerar a recomendação');
  });

  it('DEV-02 reads the ranking of an existing snapshot', async () => {
    const facade = aStubFacade(ok(PUBLIC_RANKING));
    const adapter = new ScreeningRankingProviderAdapter(facade);

    const result = await adapter.rankingOf('snapshot-1');

    if (!result.ok) throw result.error;
    expect(facade.requested).toEqual(['snapshot-1']);
    expect(result.value.snapshotId).toBe('snapshot-1');
    expect(result.value.rows).toHaveLength(3);
  });

  it('throws when the snapshot of a stored recommendation does not exist', async () => {
    const adapter = new ScreeningRankingProviderAdapter(
      aStubFacade(err(new NoQuotesError(localDate('2026-11-01')))),
    );

    await expect(adapter.rankingOf('missing')).rejects.toThrow('missing');
  });
});
