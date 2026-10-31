import { describe, expect, it } from 'vitest';

import { decimal } from '../../../../../../test/builders/statement-facts.builder.js';
import { aUniverseCandidate } from '../../../../../../test/builders/universe-candidate.builder.js';
import {
  CompleteDataSpecification,
  liquiditySpecification,
  marketCapSpecification,
  PositiveEnterpriseValueSpecification,
  PositiveTangibleCapitalSpecification,
  solventIssuerSpecification,
} from './financial-eligibility.specification.js';

describe('RF-UNI-01 financial eligibility specifications', () => {
  describe('U6 complete data', () => {
    it('UNI-10 rejects a company with missing terms, as dados_incompletos, naming each one', () => {
      const candidate = aUniverseCandidate({
        missingTerms: ['ebitAnnual', 'cash', 'shares', 'price', 'novaConta'],
      });

      expect(CompleteDataSpecification.reason).toBe('dados_incompletos');
      expect(CompleteDataSpecification.isSatisfiedBy(candidate)).toBe(false);
      expect(CompleteDataSpecification.evidenceOf(candidate)).toEqual([
        { label: 'Termo faltante', value: 'EBIT do exercício anterior' },
        { label: 'Termo faltante', value: 'Caixa e equivalentes' },
        { label: 'Termo faltante', value: 'Composição do capital' },
        { label: 'Termo faltante', value: 'Preço de todas as classes' },
        { label: 'Termo faltante', value: 'novaConta' },
      ]);
    });

    it('UNI-10 accepts a company without missing terms', () => {
      expect(CompleteDataSpecification.isSatisfiedBy(aUniverseCandidate())).toBe(true);
    });
  });

  describe('U7 liquidity', () => {
    const specification = liquiditySpecification({ minDailyLiquidity: decimal('1000000') });

    it('UNI-12 rejects liquidity below the minimum, as baixa_liquidez', () => {
      const candidate = aUniverseCandidate({ liquidity: decimal('999999.99') });

      expect(specification.reason).toBe('baixa_liquidez');
      expect(specification.isSatisfiedBy(candidate)).toBe(false);
      expect(specification.evidenceOf(candidate)).toEqual([
        { label: 'Volume médio diário', value: '999999.99' },
        { label: 'Liquidez mínima', value: '1000000' },
      ]);
    });

    it('UNI-12 keeps liquidity exactly at the minimum', () => {
      const candidate = aUniverseCandidate({ liquidity: decimal('1000000') });

      expect(specification.isSatisfiedBy(candidate)).toBe(true);
    });

    it('UNI-12 rejects a company without calculated liquidity', () => {
      const candidate = aUniverseCandidate({ liquidity: undefined });

      expect(specification.isSatisfiedBy(candidate)).toBe(false);
      expect(specification.evidenceOf(candidate)[0]).toEqual({
        label: 'Volume médio diário',
        value: 'não calculado',
      });
    });
  });

  describe('U8 market cap', () => {
    const specification = marketCapSpecification({ minMarketCap: decimal('1000000000') });

    it('UNI-13 rejects a market cap below the minimum, as valor_mercado_abaixo_minimo', () => {
      const candidate = aUniverseCandidate({ marketCap: decimal('999999999') });

      expect(specification.reason).toBe('valor_mercado_abaixo_minimo');
      expect(specification.isSatisfiedBy(candidate)).toBe(false);
      expect(specification.evidenceOf(candidate)).toEqual([
        { label: 'Valor de mercado', value: '999999999' },
        { label: 'Valor de mercado mínimo', value: '1000000000' },
      ]);
    });

    it('UNI-13 keeps a market cap exactly at the minimum', () => {
      const candidate = aUniverseCandidate({ marketCap: decimal('1000000000') });

      expect(specification.isSatisfiedBy(candidate)).toBe(true);
    });
  });

  describe('U9 solvent issuer', () => {
    const specification = solventIssuerSpecification({ excludeJudicialRecovery: true });

    it.each([
      'EM RECUPERAÇÃO JUDICIAL',
      'RECUPERAÇÃO EXTRAJUDICIAL',
      'FALIDA',
      'EM FALÊNCIA',
      'EM LIQUIDAÇÃO',
    ])('UNI-14 rejects the issuer status %s, as recuperacao_judicial', (issuerStatus) => {
      const candidate = aUniverseCandidate({ issuerStatus });

      expect(specification.reason).toBe('recuperacao_judicial');
      expect(specification.isSatisfiedBy(candidate)).toBe(false);
      expect(specification.evidenceOf(candidate)).toEqual([
        { label: 'Situação do emissor', value: issuerStatus },
      ]);
    });

    it.each(['FASE OPERACIONAL', 'PARALISADA', 'FASE PRÉ-OPERACIONAL', undefined])(
      'UNI-14 keeps the issuer status %s',
      (issuerStatus) => {
        expect(specification.isSatisfiedBy(aUniverseCandidate({ issuerStatus }))).toBe(true);
      },
    );

    it('UNI-14 keeps a company in recovery when the parameter is off', () => {
      const candidate = aUniverseCandidate({ issuerStatus: 'EM RECUPERAÇÃO JUDICIAL' });

      const isSatisfied = solventIssuerSpecification({
        excludeJudicialRecovery: false,
      }).isSatisfiedBy(candidate);

      expect(isSatisfied).toBe(true);
    });

    it('states that the issuer status was not informed when it has none', () => {
      expect(specification.evidenceOf(aUniverseCandidate({ issuerStatus: undefined }))).toEqual([
        { label: 'Situação do emissor', value: 'não informada' },
      ]);
    });
  });

  describe('U10 tangible capital', () => {
    it.each(['0', '-1'])('UNI-15 rejects a tangible capital of %s', (tangibleCapital) => {
      const candidate = aUniverseCandidate({ tangibleCapital: decimal(tangibleCapital) });

      expect(PositiveTangibleCapitalSpecification.reason).toBe('capital_tangivel_nao_positivo');
      expect(PositiveTangibleCapitalSpecification.isSatisfiedBy(candidate)).toBe(false);
      expect(PositiveTangibleCapitalSpecification.evidenceOf(candidate)).toEqual([
        { label: 'Capital tangível', value: tangibleCapital },
      ]);
    });

    it('UNI-15 keeps a positive tangible capital and rejects an uncalculated one', () => {
      const positive = aUniverseCandidate({ tangibleCapital: decimal('0.01') });
      const uncalculated = aUniverseCandidate({ tangibleCapital: undefined });

      expect(PositiveTangibleCapitalSpecification.isSatisfiedBy(positive)).toBe(true);
      expect(PositiveTangibleCapitalSpecification.isSatisfiedBy(uncalculated)).toBe(false);
    });
  });

  describe('U10 enterprise value', () => {
    it.each(['0', '-1'])('UNI-16 rejects an enterprise value of %s', (enterpriseValue) => {
      const candidate = aUniverseCandidate({ enterpriseValue: decimal(enterpriseValue) });

      expect(PositiveEnterpriseValueSpecification.reason).toBe('ev_nao_positivo');
      expect(PositiveEnterpriseValueSpecification.isSatisfiedBy(candidate)).toBe(false);
      expect(PositiveEnterpriseValueSpecification.evidenceOf(candidate)).toEqual([
        { label: 'Valor da empresa', value: enterpriseValue },
      ]);
    });

    it('UNI-16 keeps a positive enterprise value and rejects an uncalculated one', () => {
      const positive = aUniverseCandidate({ enterpriseValue: decimal('0.01') });
      const uncalculated = aUniverseCandidate({ enterpriseValue: undefined });

      expect(PositiveEnterpriseValueSpecification.isSatisfiedBy(positive)).toBe(true);
      expect(PositiveEnterpriseValueSpecification.isSatisfiedBy(uncalculated)).toBe(false);
      expect(PositiveEnterpriseValueSpecification.evidenceOf(uncalculated)).toEqual([
        { label: 'Valor da empresa', value: 'não calculado' },
      ]);
    });
  });
});
