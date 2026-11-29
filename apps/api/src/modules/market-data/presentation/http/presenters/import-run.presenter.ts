import type { ImportRunResponse } from '@mf/contracts';

import type { ImportRunReadModel } from '../../../application/read-models/import-run.read-model.js';

export function toImportRunResponse(run: ImportRunReadModel): ImportRunResponse {
  return {
    id: run.id,
    status: run.status,
    startedAt: run.startedAt.toISOString(),
    finishedAt: run.finishedAt?.toISOString() ?? null,
    sources: run.sources.map((source) => ({ ...source, message: source.message ?? null })),
  };
}
