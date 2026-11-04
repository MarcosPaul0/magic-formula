import { err, LocalDate, ok, type Result } from '@mf/shared-kernel';

import { RankingSnapshotNotFoundError } from '../../../domain/errors/ranking-snapshot-not-found.error.js';
import {
  type ComparableSnapshot,
  RankingSnapshotComparator,
} from '../../../domain/services/ranking-snapshot.comparator.js';
import type { RankingSnapshotReader } from '../../ports/ranking-snapshot-reader.port.js';
import {
  type RankingComparisonReadModel,
  toRankingComparisonReadModel,
} from '../../read-models/ranking-comparison.read-model.js';
import type { RankingSnapshotReadModel } from '../../read-models/ranking-snapshot.read-model.js';
import type { CompareRankingSnapshotsQuery } from './compare-ranking-snapshots.query.js';

function comparableOf(snapshot: RankingSnapshotReadModel): ComparableSnapshot {
  const asOf = LocalDate.parse(snapshot.asOf);
  // O reader só devolve datas gravadas a partir de um `LocalDate`: falhar aqui é bug.
  if (!asOf.ok) throw asOf.error;
  return { asOf: asOf.value, companies: snapshot.companies };
}

function summaryOf({
  id,
  asOf,
  createdAt,
  algorithmVersion,
  universeSize,
}: RankingSnapshotReadModel) {
  return { id, asOf, createdAt, algorithmVersion, universeSize };
}

/** RF-RNK-03 CA2, CMP-06, CMP-07: a comparação é regra do domínio, não da tela. */
export class CompareRankingSnapshotsHandler {
  constructor(private readonly reader: RankingSnapshotReader) {}

  async execute(
    query: CompareRankingSnapshotsQuery,
  ): Promise<Result<RankingComparisonReadModel, RankingSnapshotNotFoundError>> {
    const from = await this.reader.findById(query.from);
    if (!from) return err(new RankingSnapshotNotFoundError(query.from));
    const to = await this.reader.findById(query.to);
    if (!to) return err(new RankingSnapshotNotFoundError(query.to));
    const comparison = RankingSnapshotComparator.compare(comparableOf(from), comparableOf(to));
    return ok(
      toRankingComparisonReadModel({ from: summaryOf(from), to: summaryOf(to) }, comparison),
    );
  }
}
