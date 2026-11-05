import type {
  RankingExportContent,
  RankingExporter,
  RankingExportFormat,
} from '../../application/ports/ranking-exporter.port.js';
import type { RankingSnapshotReadModel } from '../../application/read-models/ranking-snapshot.read-model.js';

export interface SingleFormatRankingExporter {
  export(snapshot: RankingSnapshotReadModel): Promise<RankingExportContent>;
}

/** Porta `RankingExporter`: escolhe o exportador pelo formato pedido (EXP-08). */
export class RankingFileExporter implements RankingExporter {
  constructor(
    private readonly exporters: Readonly<Record<RankingExportFormat, SingleFormatRankingExporter>>,
  ) {}

  export(
    snapshot: RankingSnapshotReadModel,
    format: RankingExportFormat,
  ): Promise<RankingExportContent> {
    return this.exporters[format].export(snapshot);
  }
}
