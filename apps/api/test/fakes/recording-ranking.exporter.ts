import type {
  RankingExportContent,
  RankingExporter,
  RankingExportFormat,
} from '../../src/modules/screening/application/ports/ranking-exporter.port.js';
import type { RankingSnapshotReadModel } from '../../src/modules/screening/application/read-models/ranking-snapshot.read-model.js';

/** Guarda o que recebeu e devolve os tickers, um por linha, como conteúdo. */
export class RecordingRankingExporter implements RankingExporter {
  readonly exported: { snapshot: RankingSnapshotReadModel; format: RankingExportFormat }[] = [];

  export(
    snapshot: RankingSnapshotReadModel,
    format: RankingExportFormat,
  ): Promise<RankingExportContent> {
    this.exported.push({ snapshot, format });
    const tickers = snapshot.companies.map(({ ticker }) => ticker).join('\n');
    return Promise.resolve({
      contentType: `test/${format}`,
      content: new TextEncoder().encode(tickers),
    });
  }
}
