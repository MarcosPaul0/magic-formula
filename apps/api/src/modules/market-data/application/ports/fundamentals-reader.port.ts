import type { Decimal, LocalDate } from '@mf/shared-kernel';

import type { ListedTicker } from '../../domain/policies/ticker-completion.policy.js';
import type { StatementFacts } from '../../domain/value-objects/statement-facts.vo.js';

export interface FundamentalsReadRequest {
  readonly asOf: LocalDate;
  readonly liquidityWindowSessions: number;
  /** Pregões em que se procura o último negócio; lê-se o maior entre este valor e a janela. */
  readonly lookbackSessions: number;
}

export interface CompanyRecord {
  readonly cnpj: string;
  readonly name: string;
  readonly status: string;
  readonly issuerStatus: string | undefined;
  readonly cvmSector: string | undefined;
  /** `TP_MERC` da CVM (AD-009). */
  readonly market: string | undefined;
}

export interface CompanyListing extends ListedTicker {
  readonly cnpj: string;
}

export interface CompanyStatementFacts {
  readonly cnpj: string;
  readonly facts: StatementFacts;
}

export interface TickerActivity {
  readonly ticker: string;
  readonly specification: string;
  readonly lastClose: Decimal;
  /** RF-IND-05: pregão de `lastClose`. */
  readonly lastTradeDate: LocalDate;
  readonly sessionsSinceLastTrade: number;
  readonly averageVolume: Decimal;
  readonly averageQuantity: Decimal;
}

export interface EconomicSectorRecord {
  readonly issuerCode: string;
  readonly economicSector: string;
}

export interface FundamentalsSnapshot {
  readonly companies: readonly CompanyRecord[];
  readonly listings: readonly CompanyListing[];
  readonly statements: readonly CompanyStatementFacts[];
  readonly tickerActivity: readonly TickerActivity[];
  readonly economicSectors: readonly EconomicSectorRecord[];
}

/** RNF-PRE-03: nada do que volta tem cotação depois de `asOf` nem demonstração entregue depois. */
export interface FundamentalsReader {
  read(request: FundamentalsReadRequest): Promise<FundamentalsSnapshot>;
  lastSessionAsOf(date: LocalDate): Promise<LocalDate | undefined>;
}
