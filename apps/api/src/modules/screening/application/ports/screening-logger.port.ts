/** API-10. */
export interface UniverseCalculatedLogEntry {
  readonly asOf: string;
  readonly eligibleCount: number;
  readonly excludedCount: number;
  readonly durationMs: number;
}

export interface ScreeningLogger {
  universeCalculated(entry: UniverseCalculatedLogEntry): void;
}
