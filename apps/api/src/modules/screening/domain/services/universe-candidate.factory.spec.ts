import { describe, expect, it } from 'vitest';

import {
  aCompanyFacts,
  aStatementFacts,
} from '../../../../../test/builders/company-facts.builder.js';
import { localDate } from '../../../../../test/builders/dates.js';
import { aScreeningParameters } from '../../../../../test/builders/screening-parameters.builder.js';
import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import { aTickerFacts } from '../../../../../test/builders/universe-candidate.builder.js';
import type { CompanyFacts } from '../value-objects/company-facts.vo.js';
import { UniverseCandidateFactory } from './universe-candidate.factory.js';

const AS_OF = localDate('2026-10-30');

function build(facts: CompanyFacts, parameters = aScreeningParameters()) {
  return UniverseCandidateFactory.build(facts, { parameters, asOf: AS_OF });
}

function receivedDaysBefore(days: number): CompanyFacts {
  return aCompanyFacts({
    statement: aStatementFacts({ currentVersionReceivedAt: AS_OF.plusDays(-days) }),
  });
}

function withoutFigure(name: 'cash'): CompanyFacts {
  const statement = aStatementFacts();
  return aCompanyFacts({
    statement: {
      ...statement,
      missingFigures: [name],
      figures: { ...statement.figures, [name]: undefined },
    },
  });
}

describe('UniverseCandidateFactory', () => {
  it('calculates every indicator from the facts', () => {
    const candidate = build(aCompanyFacts());

    expect(candidate).toMatchObject({
      cnpj: '84429695000111',
      name: 'WEG SA',
      status: 'ATIVO',
      issuerStatus: 'FASE OPERACIONAL',
      sector: 'Bens Industriais',
      sectorExclusion: { kind: 'kept', isUndefinedSector: false },
      representativeTicker: 'WEGE3',
      missingTerms: [],
      markers: [],
      isPurchaseBlocked: false,
      daysSinceResults: 79,
    });
    expect(candidate.statementReferenceDate?.toString()).toBe('2026-06-30');
    expect(candidate.liquidity?.toString()).toBe('2000000');
    expect(candidate.marketCap?.toString()).toBe('10040');
    expect(candidate.ebitTtm?.toString()).toBe('300');
    expect(candidate.netWorkingCapital?.toString()).toBe('490');
    expect(candidate.tangibleCapital?.toString()).toBe('1000');
    expect(candidate.returnOnCapital?.toString()).toBe('0.3');
    expect(candidate.netDebt?.toString()).toBe('-40');
    expect(candidate.enterpriseValue?.toString()).toBe('10000');
    expect(candidate.earningsYield?.toString()).toBe('0.03');
  });

  it('applies the stored parameters to the working capital, the debt and the sectors', () => {
    const statement = aStatementFacts();
    const facts = aCompanyFacts({
      b3EconomicSector: 'Financeiro',
      statement: {
        ...statement,
        figures: { ...statement.figures, currentLiabilities: decimal('2000') },
      },
    });

    const defaults = build(facts);
    const adjusted = build(
      facts,
      aScreeningParameters({
        floorNegativeWorkingCapital: false,
        includeLeasesInDebt: true,
        includeMinorityInterestInEv: true,
        excludedSectors: ['UTILITIES'],
      }),
    );

    expect(defaults.tangibleCapital?.toString()).toBe('510');
    expect(defaults.netDebt?.toString()).toBe('-40');
    expect(defaults.sectorExclusion).toEqual({ kind: 'excluded', group: 'FINANCIAL' });
    expect(adjusted.tangibleCapital?.toString()).toBe('-600');
    expect(adjusted.netDebt?.toString()).toBe('-17');
    expect(adjusted.sectorExclusion).toEqual({ kind: 'kept', isUndefinedSector: false });
  });

  it('uses the CVM sector when there is no B3 classification and marks an undefined one', () => {
    const candidate = build(
      aCompanyFacts({
        b3EconomicSector: undefined,
        cvmSector: 'Emp. Adm. Part. - Sem Setor Principal',
      }),
    );

    expect(candidate.sector).toBe('Emp. Adm. Part. - Sem Setor Principal');
    expect(candidate.markers).toEqual(['setor_indefinido']);
  });

  it('builds a company without a statement, keeping what can be calculated', () => {
    const candidate = build(aCompanyFacts({ status: 'CANCELADA', statement: undefined }));

    expect(candidate.statementReferenceDate).toBeUndefined();
    expect(candidate.missingTerms).toEqual([]);
    expect(candidate.liquidity?.toString()).toBe('2000000');
    expect(candidate.marketCap).toBeUndefined();
    expect(candidate.tangibleCapital).toBeUndefined();
    expect(candidate.enterpriseValue).toBeUndefined();
    expect(candidate.daysSinceResults).toBeUndefined();
    expect(candidate.isPurchaseBlocked).toBe(false);
  });

  describe('RF-UNI-03 recent results', () => {
    it('UNI-18 marks resultado_recente exactly at recentResultsDays', () => {
      const candidate = build(receivedDaysBefore(7));

      expect(candidate.markers).toEqual(['resultado_recente']);
      expect(candidate.daysSinceResults).toBe(7);
    });

    it('UNI-18 does not mark a statement received one day before the window', () => {
      const candidate = build(receivedDaysBefore(8));

      expect(candidate.markers).toEqual([]);
      expect(candidate.daysSinceResults).toBe(8);
      expect(candidate.isPurchaseBlocked).toBe(false);
    });

    it('UNI-26 marks and blocks from the empty current version, not from the fallback statement', () => {
      const candidate = build(
        aCompanyFacts({
          statement: aStatementFacts({
            currentVersionReceivedAt: AS_OF,
            hasEmptyCurrentVersion: true,
          }),
        }),
      );

      expect(candidate.markers).toEqual(['resultado_recente', 'versao_vigente_sem_linhas']);
      expect(candidate.isPurchaseBlocked).toBe(true);
      expect(candidate.daysSinceResults).toBe(0);
    });

    it('UNI-19 blocks the purchase of a company with resultado_recente', () => {
      expect(build(receivedDaysBefore(0)).isPurchaseBlocked).toBe(true);
    });

    it('UNI-19 does not block the purchase when blockRecentResults is off', () => {
      const candidate = build(
        receivedDaysBefore(0),
        aScreeningParameters({ blockRecentResults: false }),
      );

      expect(candidate.markers).toEqual(['resultado_recente']);
      expect(candidate.isPurchaseBlocked).toBe(false);
    });
  });

  describe('RF-UNI-01 missing data', () => {
    it('UNI-10 lists the figures missing from the statement', () => {
      const candidate = build(withoutFigure('cash'));

      expect(candidate.missingTerms).toEqual(['cash']);
      expect(candidate.tangibleCapital).toBeUndefined();
      expect(candidate.enterpriseValue).toBeUndefined();
      expect(candidate.marketCap?.toString()).toBe('10040');
    });

    it('UNI-10 lists the EBIT once, whether or not the term is named', () => {
      const named = build(
        aCompanyFacts({
          statement: aStatementFacts({ ebitTtm: undefined, missingFigures: ['ebitAnnual'] }),
        }),
      );
      const unnamed = build(aCompanyFacts({ statement: aStatementFacts({ ebitTtm: undefined }) }));

      expect(named.missingTerms).toEqual(['ebitAnnual']);
      expect(unnamed.missingTerms).toEqual(['ebitTtm']);
    });

    it('UNI-10 lists the capital composition when the statement has none', () => {
      const candidate = build(aCompanyFacts({ statement: aStatementFacts({ shares: undefined }) }));

      expect(candidate.missingTerms).toEqual(['shares']);
      expect(candidate.marketCap).toBeUndefined();
      expect(candidate.tangibleCapital?.toString()).toBe('1000');
      expect(candidate.enterpriseValue).toBeUndefined();
    });

    it('UNI-10 lists the shares when the outstanding shares add up to zero', () => {
      const candidate = build(
        aCompanyFacts({
          statement: aStatementFacts({
            shares: { commonOutstanding: decimal('0'), preferredOutstanding: decimal('0') },
          }),
        }),
      );

      expect(candidate.missingTerms).toEqual(['shares']);
    });

    it('UNI-10 lists the price when no class has one', () => {
      const candidate = build(aCompanyFacts({ tickers: [aTickerFacts({ lastClose: undefined })] }));

      expect(candidate.missingTerms).toEqual(['price']);
    });

    it('does not treat a missing equity as missing data', () => {
      const statement = aStatementFacts();
      const candidate = build(
        aCompanyFacts({
          tickers: [aTickerFacts({ lastClose: decimal('10.04'), averageQuantity: decimal('5') })],
          statement: { ...statement, figures: { ...statement.figures, equity: undefined } },
        }),
      );

      expect(candidate.missingTerms).toEqual([]);
      expect(candidate.markers).toEqual([]);
      expect(candidate.marketCap?.toString()).toBe('10040');
    });
  });

  describe('AD-005 share scale', () => {
    const withoutEquity = (averageQuantity: string) => {
      const statement = aStatementFacts();
      return aCompanyFacts({
        tickers: [
          aTickerFacts({ lastClose: decimal('10.04'), averageQuantity: decimal(averageQuantity) }),
        ],
        statement: { ...statement, figures: { ...statement.figures, equity: undefined } },
      });
    };

    it('IND-12 tests the traded quantity when the equity is missing', () => {
      const candidate = build(withoutEquity('1001'));

      expect(candidate.marketCap?.toString()).toBe('10040000');
      expect(candidate.markers).toEqual(['quantidade_acoes_inferida']);
    });

    it('IND-12 keeps the informed quantity when the traded quantity does not exceed it', () => {
      const candidate = build(withoutEquity('1000'));

      expect(candidate.marketCap?.toString()).toBe('10040');
      expect(candidate.markers).toEqual([]);
    });
  });

  it('marks an estimated price and a statement taken from a previous version, in a fixed order', () => {
    const statement = aStatementFacts({
      currentVersionReceivedAt: AS_OF,
      hasEmptyCurrentVersion: true,
      shares: { commonOutstanding: decimal('500'), preferredOutstanding: decimal('500') },
    });

    const candidate = build(
      aCompanyFacts({
        b3EconomicSector: undefined,
        cvmSector: 'Emp. Adm. Part. - Sem Setor Principal',
        tickers: [aTickerFacts({ lastClose: decimal('10.04') })],
        statement,
      }),
    );

    expect(candidate.markers).toEqual([
      'resultado_recente',
      'preco_estimado',
      'versao_vigente_sem_linhas',
      'setor_indefinido',
    ]);
    expect(candidate.marketCap?.toString()).toBe('10040');
  });

  describe('AD-010 share count jump', () => {
    it('IND-18 marks a jump and keeps the reported shares in the market cap', () => {
      const facts = aCompanyFacts({
        statement: aStatementFacts({ previousTotalShares: decimal('100') }),
      });

      const candidate = UniverseCandidateFactory.build(facts, {
        parameters: aScreeningParameters(),
        asOf: AS_OF,
      });

      expect(candidate.markers).toContain('quantidade_acoes_suspeita');
      expect(candidate.marketCap?.toString()).toBe('10040');
    });

    it('IND-18 compares the reported total, not the total scaled by the inference', () => {
      const facts = aCompanyFacts({
        statement: aStatementFacts({
          previousTotalShares: decimal('1000'),
          figures: { ...aStatementFacts().figures, equity: decimal('10000000') },
        }),
      });

      const candidate = UniverseCandidateFactory.build(facts, {
        parameters: aScreeningParameters(),
        asOf: AS_OF,
      });

      expect(candidate.markers).toEqual(['quantidade_acoes_inferida']);
    });

    it('IND-18 does not mark without a previous total', () => {
      const candidate = UniverseCandidateFactory.build(aCompanyFacts(), {
        parameters: aScreeningParameters(),
        asOf: AS_OF,
      });

      expect(candidate.markers).not.toContain('quantidade_acoes_suspeita');
    });
  });
});
