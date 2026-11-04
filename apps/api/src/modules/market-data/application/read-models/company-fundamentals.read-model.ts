import type { EbitTerm } from '../../domain/errors/missing-ebit-terms.error.js';
import type { StatementType } from '../../domain/model/financial-statement.aggregate.js';
import type { ShareClass } from '../../domain/model/ticker-listing.entity.js';

export interface CompanyTickerReadModel {
  readonly ticker: string;
  readonly shareClass: ShareClass;
  readonly isActive: boolean;
  readonly market: string | undefined;
  /** `ESPECI` do último pregão em que o ticker foi cotado. */
  readonly specification: string | undefined;
  /** PIT-05: indefinido quando o atraso passa de `maxSessionsWithoutTrade`. */
  readonly lastClose: string | undefined;
  /** RF-IND-05: pregão do último negócio; indefinido se não foi cotado no período lido. */
  readonly lastTradeDate: string | undefined;
  /** 0 se negociou no último pregão; indefinido se não foi cotado no período lido. */
  readonly sessionsSinceLastTrade: number | undefined;
  readonly averageVolume: string;
  readonly averageQuantity: string;
}

export interface StatementFiguresReadModel {
  readonly currentAssets: string | undefined;
  readonly cash: string | undefined;
  readonly financialInvestments: string | undefined;
  readonly currentLiabilities: string | undefined;
  readonly currentLoans: string | undefined;
  readonly nonCurrentLoans: string | undefined;
  readonly fixedAssets: string | undefined;
  readonly equity: string | undefined;
  readonly minorityInterest: string | undefined;
  /** Zero quando a empresa não informa arrendamento. */
  readonly leaseLiabilities: string;
}

/** RF-IND-05: o ITR ou a DFP de onde veio um valor. */
export interface StatementDocumentReadModel {
  readonly type: StatementType;
  readonly referenceDate: string;
  readonly version: number;
  readonly receivedAt: string;
  readonly link: string;
}

/** Conta de origem de um valor, como a CVM a publica: texto de exibição, sem regra. */
export interface FigureSourceReadModel {
  readonly accountCode: string;
  readonly description: string;
  readonly value: string;
  readonly document: StatementDocumentReadModel;
}

export interface EbitTermReadModel {
  readonly term: EbitTerm;
  readonly value: string;
  readonly document: StatementDocumentReadModel;
  readonly sources: readonly FigureSourceReadModel[];
}

export type FigureSourcesReadModel = Partial<
  Record<keyof StatementFiguresReadModel, readonly FigureSourceReadModel[]>
>;

export interface CompanyStatementReadModel {
  readonly type: StatementType;
  readonly referenceDate: string;
  readonly version: number;
  readonly receivedAt: string;
  /** UNI-26: entrega da versão vigente; difere de `receivedAt` quando ela está sem linhas. */
  readonly currentVersionReceivedAt: string;
  readonly link: string;
  readonly hasEmptyCurrentVersion: boolean;
  readonly ebitTtm: string | undefined;
  /** Termos que formam `ebitTtm`; vazio quando falta algum. */
  readonly ebitTerms: readonly EbitTermReadModel[];
  /** Termos do EBIT e contas de 03 §2.2 e §2.4 sem valor no escopo escolhido. */
  readonly missingFigures: readonly string[];
  readonly figures: StatementFiguresReadModel;
  /** Só as contas com valor no escopo escolhido. */
  readonly figureSources: FigureSourcesReadModel;
  readonly shares:
    { readonly commonOutstanding: string; readonly preferredOutstanding: string } | undefined;
  /** AD-010: total em circulação como informado na demonstração anterior que tem composição. */
  readonly previousTotalShares: string | undefined;
}

export interface CompanyFundamentalsReadModel {
  readonly cnpj: string;
  readonly name: string;
  readonly status: string;
  readonly issuerStatus: string | undefined;
  readonly cvmSector: string | undefined;
  readonly market: string | undefined;
  readonly b3EconomicSector: string | undefined;
  readonly tickers: readonly CompanyTickerReadModel[];
  readonly statement: CompanyStatementReadModel | undefined;
}
