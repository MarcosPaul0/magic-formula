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

/** ITR → `QUARTERLY`, DFP → `ANNUAL`. */
export type StatementDocumentType = 'QUARTERLY' | 'ANNUAL';

/** RF-IND-05: o documento entregue à CVM de onde veio um valor. */
export interface SourceDocumentFacts {
  readonly type: StatementDocumentType;
  readonly referenceDate: LocalDate;
  readonly version: number;
  readonly receivedAt: LocalDate;
  readonly link: string;
}

/** Conta de origem de um valor: texto de exibição na memória de cálculo; nenhuma regra lê o código. */
export interface AccountSourceFacts {
  readonly accountCode: string;
  readonly description: string;
  readonly value: Decimal;
  readonly document: SourceDocumentFacts;
}

export type EbitTermName = 'ebitYtd' | 'ebitAnnual' | 'ebitPreviousYtd';

/** 03 §2.1: um termo do EBIT dos últimos 12 meses; só `ebitAnnual` quando vem de DFP. */
export interface EbitTermFacts {
  readonly term: EbitTermName;
  readonly value: Decimal;
  readonly document: SourceDocumentFacts;
  readonly sources: readonly AccountSourceFacts[];
}

export type FigureSourcesFacts = Partial<
  Record<keyof StatementFiguresFacts, readonly AccountSourceFacts[]>
>;

export interface CompanyStatementFacts {
  /** RF-IND-05: o documento de onde vieram os valores; pode ser anterior à versão vigente (AD-006). */
  readonly document: SourceDocumentFacts;
  readonly referenceDate: LocalDate;
  /** UNI-26: entrega da versão vigente, mesmo quando os valores vêm de uma demonstração anterior. */
  readonly currentVersionReceivedAt: LocalDate;
  readonly hasEmptyCurrentVersion: boolean;
  readonly ebitTtm: Decimal | undefined;
  /** Vazio quando `ebitTtm` não pôde ser calculado. */
  readonly ebitTerms: readonly EbitTermFacts[];
  readonly missingFigures: readonly string[];
  readonly figures: StatementFiguresFacts;
  readonly figureSources: FigureSourcesFacts;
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
