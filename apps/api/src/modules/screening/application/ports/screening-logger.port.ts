/** API-10. */
export interface UniverseCalculatedLogEntry {
  readonly asOf: string;
  readonly eligibleCount: number;
  readonly excludedCount: number;
  readonly durationMs: number;
}

/** SNP-15. */
export interface RankingCalculatedLogEntry {
  readonly asOf: string;
  readonly snapshotId: string;
  readonly universeSize: number;
  readonly durationMs: number;
  readonly isReused: boolean;
}

export interface ScreeningLogger {
  universeCalculated(entry: UniverseCalculatedLogEntry): void;
  rankingCalculated(entry: RankingCalculatedLogEntry): void;
}
