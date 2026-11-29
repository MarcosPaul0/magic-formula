import type {
  AccountSourceFacts,
  CompanyFacts,
  CompanyStatementFacts,
  EbitTermFacts,
} from '../../src/modules/screening/domain/value-objects/company-facts.vo.js';
import { localDate } from './dates.js';
import { aSourceDocument } from './source-document.builder.js';
import { decimal } from './statement-facts.builder.js';
import { aTickerFacts } from './universe-candidate.builder.js';

export function anAccountSource(overrides: Partial<AccountSourceFacts> = {}): AccountSourceFacts {
  return {
    accountCode: '3.05',
    description: 'Resultado Antes do Resultado Financeiro e dos Tributos',
    value: decimal('300'),
    document: aSourceDocument(),
    ...overrides,
  };
}

export function anEbitTerm(overrides: Partial<EbitTermFacts> = {}): EbitTermFacts {
  const document = overrides.document ?? aSourceDocument();
  const value = overrides.value ?? decimal('300');
  return {
    term: 'ebitAnnual',
    value,
    document,
    sources: [anAccountSource({ value, document })],
    ...overrides,
  };
}

/** 03 §2.1: LTM = 100 (ITR 2026) + 400 (DFP 2025) − 200 (ITR 2025) = 300. */
export function itrEbitTerms(): readonly EbitTermFacts[] {
  return [
    anEbitTerm({ term: 'ebitYtd', value: decimal('100') }),
    anEbitTerm({
      term: 'ebitAnnual',
      value: decimal('400'),
      document: aSourceDocument({
        type: 'ANNUAL',
        referenceDate: localDate('2025-12-31'),
        receivedAt: localDate('2026-02-20'),
        link: 'http://www.rad.cvm.gov.br/dfp',
      }),
    }),
    anEbitTerm({
      term: 'ebitPreviousYtd',
      value: decimal('200'),
      document: aSourceDocument({
        referenceDate: localDate('2025-06-30'),
        receivedAt: localDate('2025-08-10'),
        link: 'http://www.rad.cvm.gov.br/itr-2025',
      }),
    }),
  ];
}

/**
 * CGL = (1000 − 100 − 50) − (400 − 40) = 490; capital tangível = 490 + 510 = 1000; ROC = 0,3.
 * VM = 1000 × 10,04 = 10040; dívida líquida = 40 + 70 − 150 = −40; EV = 10000; EY = 0,03.
 */
export function aStatementFacts(
  overrides: Partial<CompanyStatementFacts> = {},
): CompanyStatementFacts {
  return {
    document: aSourceDocument(),
    referenceDate: localDate('2026-06-30'),
    currentVersionReceivedAt: localDate('2026-08-12'),
    hasEmptyCurrentVersion: false,
    ebitTtm: decimal('300'),
    ebitTerms: [],
    missingFigures: [],
    figures: {
      currentAssets: decimal('1000'),
      cash: decimal('100'),
      financialInvestments: decimal('50'),
      currentLiabilities: decimal('400'),
      currentLoans: decimal('40'),
      nonCurrentLoans: decimal('70'),
      fixedAssets: decimal('510'),
      equity: decimal('900'),
      minorityInterest: decimal('9'),
      leaseLiabilities: decimal('14'),
    },
    figureSources: {},
    shares: { commonOutstanding: decimal('1000'), preferredOutstanding: decimal('0') },
    previousTotalShares: undefined,
    ...overrides,
  };
}

export function aCompanyFacts(overrides: Partial<CompanyFacts> = {}): CompanyFacts {
  return {
    cnpj: '84429695000111',
    name: 'WEG SA',
    status: 'ATIVO',
    issuerStatus: 'FASE OPERACIONAL',
    cvmSector: 'Emp. Adm. Part. - Máqs., Equip., Veíc. e Peças',
    market: 'BOLSA',
    b3EconomicSector: 'Bens Industriais',
    tickers: [aTickerFacts({ lastClose: decimal('10.04') })],
    statement: aStatementFacts(),
    ...overrides,
  };
}
