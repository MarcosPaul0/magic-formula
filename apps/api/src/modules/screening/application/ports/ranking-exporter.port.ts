import type { RankingSnapshotReadModel } from '../read-models/ranking-snapshot.read-model.js';

/** RF-EXP-01: os formatos aceitos (EXP-08). */
export type RankingExportFormat = 'csv' | 'xlsx';

export interface RankingExportContent {
  readonly contentType: string;
  readonly content: Uint8Array;
}

/** EXP-03..06: grava o snapshot, já na ordem da posição final, no formato pedido. */
export interface RankingExporter {
  export(
    snapshot: RankingSnapshotReadModel,
    format: RankingExportFormat,
  ): Promise<RankingExportContent>;
}
