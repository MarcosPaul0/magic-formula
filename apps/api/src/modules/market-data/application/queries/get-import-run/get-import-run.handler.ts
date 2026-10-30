import { err, ok, type Result } from '@mf/shared-kernel';

import { ImportRunNotFoundError } from '../../../domain/errors/import-run-not-found.error.js';
import type { ImportRunRepository } from '../../../domain/repositories/import-run.repository.js';
import type { ImportRunReadModel } from '../../read-models/import-run.read-model.js';

/** REG-08: o que a tela consulta a cada 2 segundos enquanto a execução roda. */
export class GetImportRunHandler {
  constructor(private readonly runs: Pick<ImportRunRepository, 'findById'>) {}

  async execute(runId: string): Promise<Result<ImportRunReadModel>> {
    const run = await this.runs.findById(runId);
    if (!run) return err(new ImportRunNotFoundError(runId));
    return ok({
      id: run.id,
      status: run.status,
      startedAt: run.startedAt,
      finishedAt: run.finishedAt,
      sources: run.sources.map(({ id, source, result, message }) => ({
        id,
        source,
        result,
        message,
      })),
    });
  }
}
