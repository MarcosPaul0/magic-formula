import type { PlannedImportSource } from '../start-import-run/import-run-task.js';

export interface ProcessImportRunCommand {
  readonly runId: string;
  readonly sources: readonly PlannedImportSource[];
}
