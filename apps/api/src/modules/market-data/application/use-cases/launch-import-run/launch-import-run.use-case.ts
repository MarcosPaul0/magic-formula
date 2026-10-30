import { ok, type Result } from '@mf/shared-kernel';

import type { ImportLogger } from '../../ports/import-logger.port.js';
import type { ProcessImportRunUseCase } from '../process-import-run/process-import-run.use-case.js';
import type { StartImportRunCommand } from '../start-import-run/start-import-run.command.js';
import type { StartImportRunUseCase } from '../start-import-run/start-import-run.use-case.js';

export interface LaunchImportRunDependencies {
  readonly start: Pick<StartImportRunUseCase, 'execute'>;
  readonly process: Pick<ProcessImportRunUseCase, 'execute'>;
  readonly logger: Pick<ImportLogger, 'importRunCrashed'>;
}

/** DL-01: devolve o ID assim que a execução existe; as fontes seguem em segundo plano. */
export class LaunchImportRunUseCase {
  constructor(private readonly deps: LaunchImportRunDependencies) {}

  async execute(command: StartImportRunCommand): Promise<Result<{ readonly runId: string }>> {
    const started = await this.deps.start.execute(command);
    if (!started.ok) return started;
    const { runId } = started.value;
    void this.deps.process.execute(started.value).catch((error: unknown) => {
      this.deps.logger.importRunCrashed({
        runId,
        reason: error instanceof Error ? error.message : String(error),
      });
    });
    return ok({ runId });
  }
}
