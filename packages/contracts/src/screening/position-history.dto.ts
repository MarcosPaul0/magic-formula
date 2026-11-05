import { z } from 'zod';

import { LocalDateStringSchema } from '../common/local-date-string.js';

/** HIS-01, HIS-02: uma linha por snapshot; `isRanked` falso é "Fora do ranking" na tela. */
export const PositionHistoryEntrySchema = z.object({
  snapshotId: z.string().min(1),
  asOf: LocalDateStringSchema,
  createdAt: z.iso.datetime(),
  isRanked: z.boolean(),
  finalPosition: z.number().int().positive().nullable(),
  decile: z.number().int().min(1).max(10).nullable(),
  isTopRanked: z.boolean(),
});

/** HIS-03: data-base decrescente e, na mesma data-base, criação decrescente. */
export const PositionHistorySchema = z.array(PositionHistoryEntrySchema);

export type PositionHistoryEntryDto = z.infer<typeof PositionHistoryEntrySchema>;
