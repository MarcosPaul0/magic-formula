import { beforeEach, describe, expect, it } from 'vitest';

import { aCompanyFacts } from '../../../../../../test/builders/company-facts.builder.js';
import { localDate } from '../../../../../../test/builders/dates.js';
import { aScreeningParameters } from '../../../../../../test/builders/screening-parameters.builder.js';
import { decimal } from '../../../../../../test/builders/statement-facts.builder.js';
import { aTickerFacts } from '../../../../../../test/builders/universe-candidate.builder.js';
import { FakeFundamentalsProvider } from '../../../../../../test/fakes/fake-fundamentals.provider.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { FixedStopwatch } from '../../../../../../test/fakes/fixed-stopwatch.js';
import { InMemoryScreeningLogger } from '../../../../../../test/fakes/in-memory-screening.logger.js';
import { InMemoryScreeningParametersRepository } from '../../../../../../test/fakes/in-memory-screening-parameters.repository.js';
import type { CompanyFacts } from '../../../domain/value-objects/company-facts.vo.js';
import { GetUniverseHandler } from './get-universe.handler.js';

const TODAY = localDate('2026-10-31');
const LAST_SESSION = localDate('2026-10-30');

function eligible(cnpj: string, ticker: string): CompanyFacts {
  return aCompanyFacts({
    cnpj,
    name: `Empresa ${ticker}`,
    tickers: [
      aTickerFacts({
        ticker,
        lastClose: decimal('10000000'),
      }),
    ],
  });
}

const VALE = eligible('33592510000154', 'VALE3');
const AMBEV = eligible('07526557000100', 'ABEV3');
const LOW_LIQUIDITY = aCompanyFacts({
  cnpj: '11111111000111',
  name: 'Baixa Liquidez SA',
  tickers: [
    aTickerFacts({ ticker: 'BAIX3', lastClose: decimal('10000000'), averageVolume: decimal('10') }),
  ],
});
const DELISTED = aCompanyFacts({
  cnpj: '22222222000122',
  name: 'Alfa Cancelada SA',
  status: 'CANCELADA',
  statement: undefined,
});

describe('RF-UNI-04 GetUniverseHandler', () => {
  let fundamentals: FakeFundamentalsProvider;
  let parameters: InMemoryScreeningParametersRepository;
  let logger: InMemoryScreeningLogger;
  let handler: GetUniverseHandler;

  beforeEach(() => {
    fundamentals = new FakeFundamentalsProvider(
      [VALE, LOW_LIQUIDITY, DELISTED, AMBEV],
      LAST_SESSION,
    );
    parameters = new InMemoryScreeningParametersRepository();
    logger = new InMemoryScreeningLogger();
    handler = new GetUniverseHandler({
      fundamentals,
      parameters,
      clock: new FixedClock(TODAY),
      logger,
      stopwatch: new FixedStopwatch(125),
    });
  });

  it('returns eligible and excluded companies with decimals as strings', async () => {
    const result = await handler.execute({ asOf: LAST_SESSION });

    expect(result).toEqual({
      ok: true,
      value: {
        asOf: '2026-10-30',
        reasons: expect.arrayContaining([
          { code: 'ev_nao_positivo', text: 'Valor da empresa zero ou negativo' },
        ]) as unknown,
        eligible: [
          {
            cnpj: '07526557000100',
            name: 'Empresa ABEV3',
            ticker: 'ABEV3',
            sector: 'Bens Industriais',
            netWorkingCapital: '490',
            tangibleCapital: '1000',
            netDebt: '-40',
            enterpriseValue: '9999999960',
            ebitTtm: '300',
            marketCap: '10000000000',
            liquidity: '2000000',
            returnOnCapital: '0.3',
            earningsYield: '0.00000003000000012000000048000000192000001',
            markers: [],
            isPurchaseBlocked: false,
            daysSinceResults: 79,
          },
          expect.objectContaining({ ticker: 'VALE3' }),
        ],
        excluded: [
          {
            cnpj: '22222222000122',
            name: 'Alfa Cancelada SA',
            ticker: 'WEGE3',
            reasonCode: 'nao_listada',
            reasonText: 'Empresa sem registro ativo na CVM',
            evidence: [{ label: 'Situação na CVM', value: 'CANCELADA' }],
          },
          {
            cnpj: '11111111000111',
            name: 'Baixa Liquidez SA',
            ticker: 'BAIX3',
            reasonCode: 'baixa_liquidez',
            reasonText: 'Liquidez abaixo do mínimo',
            evidence: [
              { label: 'Volume médio diário', value: '10' },
              { label: 'Liquidez mínima', value: '1000000' },
            ],
          },
        ],
      },
    });
  });

  it('PIT-07 returns the same result, in the same order, for the same data and parameters', async () => {
    const first = await handler.execute({ asOf: LAST_SESSION });
    fundamentals.companies = [AMBEV, DELISTED, LOW_LIQUIDITY, VALE];

    const second = await handler.execute({ asOf: LAST_SESSION });

    expect(second).toEqual(first);
    if (!second.ok) throw second.error;
    expect(second.value.eligible.map(({ ticker }) => ticker)).toEqual(['ABEV3', 'VALE3']);
    expect(second.value.excluded.map(({ name }) => name)).toEqual([
      'Alfa Cancelada SA',
      'Baixa Liquidez SA',
    ]);
  });

  it('API-10 logs the as-of date, the counts and the duration', async () => {
    await handler.execute({ asOf: LAST_SESSION });

    expect(logger.entries).toEqual([
      { asOf: '2026-10-30', eligibleCount: 2, excludedCount: 2, durationMs: 125 },
    ]);
  });

  it('API-10 logs nothing when the universe is not calculated', async () => {
    await handler.execute({ asOf: localDate('2026-11-01') });

    expect(logger.entries).toEqual([]);
  });

  it('API-02 uses the last imported session when asOf is omitted', async () => {
    const result = await handler.execute({ asOf: undefined });

    if (!result.ok) throw result.error;
    expect(result.value.asOf).toBe('2026-10-30');
    expect(fundamentals.queries[0]?.asOf.toString()).toBe('2026-10-30');
  });

  it('keeps an as-of date that is not a session', async () => {
    const result = await handler.execute({ asOf: TODAY });

    if (!result.ok) throw result.error;
    expect(result.value.asOf).toBe('2026-10-31');
    expect(fundamentals.queries[0]?.asOf.toString()).toBe('2026-10-31');
  });

  it('API-03 refuses an as-of date after today', async () => {
    const result = await handler.execute({ asOf: localDate('2026-11-01') });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('SCREENING_AS_OF_IN_FUTURE');
    expect(result.error.message).toBe(
      'A data-base 2026-11-01 está no futuro. Escolha uma data até 2026-10-31.',
    );
    expect(fundamentals.queries).toEqual([]);
  });

  it('API-05 refuses an as-of date without a quote up to it', async () => {
    const result = await handler.execute({ asOf: localDate('2026-10-29') });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('SCREENING_NO_QUOTES');
    expect(result.error.message).toBe(
      'Não há cotação importada até 2026-10-29. Importe as cotações em Dados.',
    );
  });

  it('API-05 refuses an omitted as-of date when nothing was imported', async () => {
    fundamentals.lastSession = undefined;

    const result = await handler.execute({ asOf: undefined });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('SCREENING_NO_QUOTES');
    expect(result.error.message).toContain('2026-10-31');
  });

  it('reads the windows from the stored parameters, looking one session past the maximum delay', async () => {
    await parameters.save(
      aScreeningParameters({ liquidityWindowSessions: 21, maxSessionsWithoutTrade: 3 }),
    );

    await handler.execute({ asOf: LAST_SESSION });

    const query = fundamentals.queries[0];
    expect(query?.liquidityWindowSessions).toBe(21);
    expect(query?.maxSessionsWithoutTrade).toBe(3);
    expect(query?.lookbackSessions).toBe(4);
  });

  it('filters with the stored parameters', async () => {
    await parameters.save(aScreeningParameters({ minDailyLiquidity: decimal('10') }));

    const result = await handler.execute({ asOf: LAST_SESSION });

    if (!result.ok) throw result.error;
    expect(result.value.eligible.map(({ ticker }) => ticker)).toEqual(['ABEV3', 'BAIX3', 'VALE3']);
  });
});
