import type { RankingExportFormat } from '../../ports/ranking-exporter.port.js';

export interface ExportRankingQuery {
  readonly snapshotId: string;
  readonly format: RankingExportFormat;
}
