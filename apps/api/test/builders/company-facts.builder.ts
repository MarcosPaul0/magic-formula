import type {
  CompanyFacts,
  CompanyStatementFacts,
} from '../../src/modules/screening/domain/value-objects/company-facts.vo.js';
import { localDate } from './dates.js';
import { decimal } from './statement-facts.builder.js';
import { aTickerFacts } from './universe-candidate.builder.js';

/**
 * CGL = (1000 − 100 − 50) − (400 − 40) = 490; capital tangível = 490 + 510 = 1000; ROC = 0,3.
 * VM = 1000 × 10,04 = 10040; dívida líquida = 40 + 70 − 150 = −40; EV = 10000; EY = 0,03.
 */
export function aStatementFacts(
  overrides: Partial<CompanyStatementFacts> = {},
): CompanyStatementFacts {
  return {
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
