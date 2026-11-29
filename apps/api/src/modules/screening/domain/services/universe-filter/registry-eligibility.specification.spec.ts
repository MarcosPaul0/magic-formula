import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import {
  aTickerFacts,
  aUniverseCandidate,
} from '../../../../../../test/builders/universe-candidate.builder.js';
import type { UniverseCandidate } from '../../value-objects/universe-candidate.vo.js';
import {
  currentStatementSpecification,
  hasStockExchangeEvidence,
  ListedCompanySpecification,
  NotFinancialSectorSpecification,
  NotForeignSpecification,
  NotUtilitySectorSpecification,
  ShareTickerSpecification,
} from './registry-eligibility.specification.js';

describe('RF-UNI-01 registry eligibility specifications', () => {
  describe('U1 listed company', () => {
    it('UNI-03 rejects a company whose status is not ATIVO, as nao_listada', () => {
      const candidate = aUniverseCandidate({ status: 'CANCELADA' });

      expect(ListedCompanySpecification.reason).toBe('nao_listada');
      expect(ListedCompanySpecification.isSatisfiedBy(candidate)).toBe(false);
      expect(ListedCompanySpecification.evidenceOf(candidate)).toEqual([
        { label: 'Situação na CVM', value: 'CANCELADA' },
      ]);
    });

    it('UNI-03 accepts a company whose status is ATIVO', () => {
      expect(ListedCompanySpecification.isSatisfiedBy(aUniverseCandidate())).toBe(true);
    });
  });

  describe('U1 with FCA evidence', () => {
    const otherMarket = (tickers: UniverseCandidate['tickers']) =>
      aUniverseCandidate({ market: undefined, tickers });

    it('UNI-23 accepts an active company with an empty market and an active share in Bolsa', () => {
      expect(ListedCompanySpecification.isSatisfiedBy(otherMarket([aTickerFacts()]))).toBe(true);
    });

    it('UNI-23 accepts an active company of another market with an active share in Bolsa', () => {
      const candidate = aUniverseCandidate({ market: 'BALCÃO ORGANIZADO' });

      expect(ListedCompanySpecification.isSatisfiedBy(candidate)).toBe(true);
    });

    it('UNI-23 rejects a cancelled company even with an active share in Bolsa', () => {
      const candidate = aUniverseCandidate({ market: undefined, status: 'CANCELADA' });

      expect(ListedCompanySpecification.isSatisfiedBy(candidate)).toBe(false);
    });

    it.each([
      ['an inactive ticker', aTickerFacts({ isActive: false })],
      ['a ticker of another market', aTickerFacts({ market: 'Balcão Organizado' })],
      ['a BDR', aTickerFacts({ shareClass: 'BDR' })],
    ])('UNI-24 finds no stock exchange evidence with only %s', (_, ticker) => {
      expect(hasStockExchangeEvidence(otherMarket([ticker]))).toBe(false);
      expect(ListedCompanySpecification.isSatisfiedBy(otherMarket([ticker]))).toBe(false);
    });

    it('UNI-23 keeps the BOLSA market as evidence without any ticker', () => {
      expect(hasStockExchangeEvidence(aUniverseCandidate({ tickers: [] }))).toBe(true);
    });
  });

  describe('U2 share ticker', () => {
    it('UNI-04 rejects a company without tickers, as sem_ticker_acao', () => {
      const candidate = aUniverseCandidate({ tickers: [] });

      expect(ShareTickerSpecification.reason).toBe('sem_ticker_acao');
      expect(ShareTickerSpecification.isSatisfiedBy(candidate)).toBe(false);
      expect(ShareTickerSpecification.evidenceOf(candidate)).toEqual([
        { label: 'Tickers no cadastro', value: 'nenhum' },
      ]);
    });

    it.each([
      ['inactive', { isActive: false }],
      ['outside Bolsa', { market: 'Balcão Organizado' }],
      ['BDR only', { shareClass: 'BDR' as const }],
    ])('UNI-04 rejects a company whose only ticker is %s', (_, overrides) => {
      const candidate = aUniverseCandidate({
        tickers: [aTickerFacts({ ticker: 'ABCD3', ...overrides })],
      });

      expect(ShareTickerSpecification.isSatisfiedBy(candidate)).toBe(false);
      expect(ShareTickerSpecification.evidenceOf(candidate)).toEqual([
        { label: 'Tickers no cadastro', value: 'ABCD3' },
      ]);
    });

    it.each(['ON', 'PN', 'UNIT'] as const)('UNI-04 accepts an active %s ticker in Bolsa', (cls) => {
      const candidate = aUniverseCandidate({ tickers: [aTickerFacts({ shareClass: cls })] });

      expect(ShareTickerSpecification.isSatisfiedBy(candidate)).toBe(true);
    });
  });

  describe('U3 not foreign', () => {
    it('UNI-05 rejects a company with an active BDR ticker, as estrangeira_bdr', () => {
      const candidate = aUniverseCandidate({
        tickers: [
          aTickerFacts({ ticker: 'ABCD3' }),
          aTickerFacts({ ticker: 'ABCD34', shareClass: 'BDR', specification: undefined }),
        ],
      });

      expect(NotForeignSpecification.reason).toBe('estrangeira_bdr');
      expect(NotForeignSpecification.isSatisfiedBy(candidate)).toBe(false);
      expect(NotForeignSpecification.evidenceOf(candidate)).toEqual([
        { label: 'Tickers de BDR', value: 'ABCD34' },
      ]);
    });

    it('UNI-05 rejects a company with a quote whose ESPECI starts with DR', () => {
      const candidate = aUniverseCandidate({
        tickers: [aTickerFacts({ ticker: 'ABCD3', specification: 'DRN' })],
      });

      expect(NotForeignSpecification.isSatisfiedBy(candidate)).toBe(false);
    });

    it('UNI-05 accepts an inactive BDR ticker and an ESPECI that only contains DR', () => {
      const candidate = aUniverseCandidate({
        tickers: [
          aTickerFacts({
            ticker: 'ABCD34',
            shareClass: 'BDR',
            isActive: false,
            specification: undefined,
          }),
          aTickerFacts({ ticker: 'ABCD3', specification: 'ON  DR' }),
        ],
      });

      expect(NotForeignSpecification.isSatisfiedBy(candidate)).toBe(true);
    });
  });

  describe('U4 sector', () => {
    it('uses a specification for each excluded group, with the sector as evidence', () => {
      const financial = aUniverseCandidate({
        sector: 'Financeiro',
        sectorExclusion: { kind: 'excluded', group: 'FINANCIAL' },
      });
      const utility = aUniverseCandidate({
        sector: 'Utilidade Pública',
        sectorExclusion: { kind: 'excluded', group: 'UTILITIES' },
      });

      expect(NotFinancialSectorSpecification.reason).toBe('setor_financeiro');
      expect(NotFinancialSectorSpecification.isSatisfiedBy(financial)).toBe(false);
      expect(NotFinancialSectorSpecification.isSatisfiedBy(utility)).toBe(true);
      expect(NotFinancialSectorSpecification.evidenceOf(financial)).toEqual([
        { label: 'Setor', value: 'Financeiro' },
      ]);
      expect(NotUtilitySectorSpecification.reason).toBe('setor_utilidade_publica');
      expect(NotUtilitySectorSpecification.isSatisfiedBy(utility)).toBe(false);
      expect(NotUtilitySectorSpecification.isSatisfiedBy(financial)).toBe(true);
      expect(NotUtilitySectorSpecification.evidenceOf(utility)).toEqual([
        { label: 'Setor', value: 'Utilidade Pública' },
      ]);
    });

    it('accepts a kept company', () => {
      const candidate = aUniverseCandidate();

      expect(NotFinancialSectorSpecification.isSatisfiedBy(candidate)).toBe(true);
      expect(NotUtilitySectorSpecification.isSatisfiedBy(candidate)).toBe(true);
    });

    it('states that the sector was not informed when it has none', () => {
      expect(
        NotFinancialSectorSpecification.evidenceOf(aUniverseCandidate({ sector: undefined })),
      ).toEqual([{ label: 'Setor', value: 'não informado' }]);
    });
  });

  describe('U5 current statement', () => {
    const specification = currentStatementSpecification({
      asOf: localDate('2026-10-30'),
      maxStatementAgeDays: 200,
    });

    it('UNI-09 rejects a company without a current statement, as dados_desatualizados', () => {
      const candidate = aUniverseCandidate({ statementReferenceDate: undefined });

      expect(specification.reason).toBe('dados_desatualizados');
      expect(specification.isSatisfiedBy(candidate)).toBe(false);
      expect(specification.evidenceOf(candidate)).toEqual([
        { label: 'Data de referência da demonstração', value: 'nenhuma' },
        { label: 'Idade máxima (dias)', value: '200' },
      ]);
    });

    it('UNI-09 rejects a statement one day older than the maximum age', () => {
      const candidate = aUniverseCandidate({
        statementReferenceDate: localDate('2026-04-12'),
      });

      expect(specification.isSatisfiedBy(candidate)).toBe(false);
      expect(specification.evidenceOf(candidate)).toEqual([
        { label: 'Data de referência da demonstração', value: '2026-04-12' },
        { label: 'Idade máxima (dias)', value: '200' },
      ]);
    });

    it('UNI-09 accepts a statement exactly at the maximum age', () => {
      const candidate = aUniverseCandidate({
        statementReferenceDate: localDate('2026-04-13'),
      });

      expect(specification.isSatisfiedBy(candidate)).toBe(true);
    });
  });
});
