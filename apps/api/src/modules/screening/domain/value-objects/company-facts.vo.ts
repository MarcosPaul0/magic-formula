import type { Decimal, LocalDate } from '@mf/shared-kernel';

import type { TickerFacts } from './ticker-facts.vo.js';

export interface StatementFiguresFacts {
  readonly currentAssets: Decimal | undefined;
  readonly cash: Decimal | undefined;
  readonly financialInvestments: Decimal | undefined;
  readonly currentLiabilities: Decimal | undefined;
  readonly currentLoans: Decimal | undefined;
  readonly nonCurrentLoans: Decimal | undefined;
  readonly fixedAssets: Decimal | undefined;
  readonly equity: Decimal | undefined;
  readonly minorityInterest: Decimal | undefined;
  readonly leaseLiabilities: Decimal;
}

export interface CompanyStatementFacts {
  readonly referenceDate: LocalDate;
  /** UNI-26: entrega da versão vigente, mesmo quando os valores vêm de uma demonstração anterior. */
  readonly currentVersionReceivedAt: LocalDate;
  readonly hasEmptyCurrentVersion: boolean;
  readonly ebitTtm: Decimal | undefined;
  readonly missingFigures: readonly string[];
  readonly figures: StatementFiguresFacts;
  readonly shares:
    { readonly commonOutstanding: Decimal; readonly preferredOutstanding: Decimal } | undefined;
  /** AD-010: total informado na demonstração anterior, antes de qualquer inferência de escala. */
  readonly previousTotalShares: Decimal | undefined;
}

/** Fatos point-in-time de uma empresa, já na linguagem de `screening`. */
export interface CompanyFacts {
  readonly cnpj: string;
  readonly name: string;
  readonly status: string;
  readonly issuerStatus: string | undefined;
  readonly cvmSector: string | undefined;
  /** `TP_MERC` do cadastro (AD-009). */
  readonly market: string | undefined;
  readonly b3EconomicSector: string | undefined;
  readonly tickers: readonly TickerFacts[];
  readonly statement: CompanyStatementFacts | undefined;
}
