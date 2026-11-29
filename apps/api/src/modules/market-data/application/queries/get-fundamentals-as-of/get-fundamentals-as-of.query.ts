import type { LocalDate } from '@mf/shared-kernel';

export interface GetFundamentalsAsOfQuery {
  readonly asOf: LocalDate;
  readonly liquidityWindowSessions: number;
  readonly lookbackSessions: number;
  readonly maxSessionsWithoutTrade: number;
}
