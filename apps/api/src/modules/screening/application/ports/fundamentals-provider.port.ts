import type { LocalDate } from '@mf/shared-kernel';

import type { CompanyFacts } from '../../domain/value-objects/company-facts.vo.js';

export interface FundamentalsQuery {
  readonly asOf: LocalDate;
  readonly liquidityWindowSessions: number;
  readonly lookbackSessions: number;
  readonly maxSessionsWithoutTrade: number;
}

/** API-09: fundamentos point-in-time, sem saber de onde vêm. */
export interface FundamentalsProvider {
  fundamentalsAsOf(query: FundamentalsQuery): Promise<readonly CompanyFacts[]>;
  lastSessionAsOf(date: LocalDate): Promise<LocalDate | undefined>;
}
