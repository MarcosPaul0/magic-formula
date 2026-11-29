import { type Clock, ok, type Result } from '@mf/shared-kernel';

import type { ImportRunRepository } from '../../../domain/repositories/import-run.repository.js';
import type { ImportLogger } from '../../ports/import-logger.port.js';
import type { ProcessImportRunUseCase } from '../process-import-run/process-import-run.use-case.js';
import type { StartImportRunCommand } from '../start-import-run/start-import-run.command.js';
import type { StartImportRunUseCase } from '../start-import-run/start-import-run.use-case.js';

export interface LaunchImportRunDependencies {
  readonly start: Pick<StartImportRunUseCase, 'execute'>;
  readonly process: Pick<ProcessImportRunUseCase, 'execute'>;
  readonly logger: Pick<ImportLogger, 'importRunCrashed'>;
  readonly runs: Pick<ImportRunRepository, 'findById' | 'save'>;
  readonly clock: Clock;
}

function reasonOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** DL-01: devolve o ID assim que a execução existe; as fontes seguem em segundo plano. */
export class LaunchImportRunUseCase {
  constructor(private readonly deps: LaunchImportRunDependencies) {}

  async execute(command: StartImportRunCommand): Promise<Result<{ readonly runId: string }>> {
    const started = await this.deps.start.execute(command);
    if (!started.ok) return started;
    const { runId } = started.value;
    void this.deps.process.execute(started.value).catch(async (error: unknown) => {
      this.deps.logger.importRunCrashed({ runId, reason: reasonOf(error) });
      await this.failCrashedRun(runId);
    });
    return ok({ runId });
  }

  /** DL-12: uma execução presa em `RUNNING` recusaria toda atualização até o próximo boot. */
  private async failCrashedRun(runId: string): Promise<void> {
    try {
      const run = await this.deps.runs.findById(runId);
      if (!run?.failUnexpectedly(this.deps.clock.now()).ok) return;
      await this.deps.runs.save(run);
    } catch (error) {
      const reason = `Não foi possível marcar a execução como falha: ${reasonOf(error)}`;
      this.deps.logger.importRunCrashed({ runId, reason });
    }
  }
}
