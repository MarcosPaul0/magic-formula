import type { PositionHistoryEntryDto } from '@mf/contracts';

import type { PositionHistoryEntryReadModel } from '../../../application/read-models/ranking-snapshot.read-model.js';

/** HIS-01, HIS-02: fora do ranking, a posição e o decil viajam como `null`. */
export function toPositionHistoryDto(
  entries: readonly PositionHistoryEntryReadModel[],
): PositionHistoryEntryDto[] {
  return entries.map((entry) => ({
    ...entry,
    finalPosition: entry.finalPosition ?? null,
    decile: entry.decile ?? null,
  }));
}
