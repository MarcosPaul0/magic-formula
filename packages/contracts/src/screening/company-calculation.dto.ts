import { z } from 'zod';

import { RankedCompanySchema, RankingSnapshotSummarySchema } from './ranking-snapshot.dto.js';

/** DET-05: a linha de uma empresa, com a memória, e o snapshot de onde ela veio. */
export const CompanyCalculationSchema = z.object({
  snapshot: RankingSnapshotSummarySchema,
  company: RankedCompanySchema,
});

export type CompanyCalculationDto = z.infer<typeof CompanyCalculationSchema>;
