import { err, ok, type Result } from '@mf/shared-kernel';

import { RankingSnapshotNotFoundError } from '../../../domain/errors/ranking-snapshot-not-found.error.js';
import type { RankingExporter } from '../../ports/ranking-exporter.port.js';
import type { RankingSnapshotReader } from '../../ports/ranking-snapshot-reader.port.js';
import type { RankingSnapshotReadModel } from '../../read-models/ranking-snapshot.read-model.js';
import type { ExportRankingQuery } from './export-ranking.query.js';

export interface ExportedRankingFile {
  /** EXP-01, EXP-02: `ranking-AAAA-MM-DD.<formato>`, pela data-base. */
  readonly fileName: string;
  readonly contentType: string;
  readonly content: Uint8Array;
}

/** EXP-07: as linhas saem na ordem da posição final. */
function inFinalPositionOrder(snapshot: RankingSnapshotReadModel): RankingSnapshotReadModel {
  const companies = [...snapshot.companies].sort(
    (left, right) => left.finalPosition - right.finalPosition,
  );
  return { ...snapshot, companies };
}

/** RF-EXP-01: o arquivo de um snapshot em CSV ou XLSX. */
export class ExportRankingHandler {
  constructor(
    private readonly reader: RankingSnapshotReader,
    private readonly exporter: RankingExporter,
  ) {}

  async execute(
    query: ExportRankingQuery,
  ): Promise<Result<ExportedRankingFile, RankingSnapshotNotFoundError>> {
    const snapshot = await this.reader.findById(query.snapshotId);
    if (!snapshot) return err(new RankingSnapshotNotFoundError(query.snapshotId));
    const file = await this.exporter.export(inFinalPositionOrder(snapshot), query.format);
    return ok({ fileName: `ranking-${snapshot.asOf}.${query.format}`, ...file });
  }
}
