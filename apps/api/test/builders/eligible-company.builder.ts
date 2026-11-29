import type { EligibleCompany } from '../../src/modules/screening/domain/value-objects/universe-listing.vo.js';
import { anAccountSource, itrEbitTerms } from './company-facts.builder.js';
import { localDate } from './dates.js';
import { aSourceDocument } from './source-document.builder.js';
import { decimal } from './statement-facts.builder.js';
import { aCalculationProvenance } from './universe-candidate.builder.js';

/**
 * Os números de `aStatementFacts()`: EBIT 300, CGL 490, capital tangível 1000, ROC 0,3,
 * VM 10040, dívida líquida −40, EV 10000, EY 0,03; EBIT LTM vindo de ITR.
 */
export function anEligibleCompany(overrides: Partial<EligibleCompany> = {}): EligibleCompany {
  const document = aSourceDocument();
  return {
    cnpj: '84429695000111',
    name: 'WEG SA',
    ticker: 'WEGE3',
    sector: 'Bens Industriais',
    netWorkingCapital: decimal('490'),
    tangibleCapital: decimal('1000'),
    netDebt: decimal('-40'),
    enterpriseValue: decimal('10000'),
    ebitTtm: decimal('300'),
    marketCap: decimal('10040'),
    liquidity: decimal('2000000'),
    returnOnCapital: decimal('0.3'),
    earningsYield: decimal('0.03'),
    markers: [],
    isPurchaseBlocked: false,
    daysSinceResults: 79,
    provenance: aCalculationProvenance({
      document,
      ebitTerms: itrEbitTerms(),
      figureSources: {
        cash: [
          anAccountSource({
            accountCode: '1.01.01',
            description: 'Caixa e Equivalentes de Caixa',
            value: decimal('100'),
            document,
          }),
        ],
        currentAssets: [
          anAccountSource({
            accountCode: '1.01',
            description: 'Ativo Circulante',
            value: decimal('1000'),
            document,
          }),
        ],
      },
      marketCapPrices: [
        {
          ticker: 'WEGE3',
          shareClass: 'ON',
          price: decimal('10.04'),
          tradeDate: localDate('2026-10-30'),
          outstandingShares: decimal('1000'),
        },
      ],
    }),
    ...overrides,
  };
}
