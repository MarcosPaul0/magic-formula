export interface SaveScreeningParametersCommand {
  readonly minDailyLiquidity: string;
  readonly liquidityWindowSessions: number;
  readonly minMarketCap: string;
  readonly maxStatementAgeDays: number;
  readonly recentResultsDays: number;
  readonly blockRecentResults: boolean;
  readonly floorNegativeWorkingCapital: boolean;
  readonly includeLeasesInDebt: boolean;
  readonly includeMinorityInterestInEv: boolean;
  readonly maxSessionsWithoutTrade: number;
  readonly excludeJudicialRecovery: boolean;
  readonly excludedSectors: readonly string[];
}
