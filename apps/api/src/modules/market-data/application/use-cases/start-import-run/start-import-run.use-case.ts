import { type Clock, err, ok, type Result, type UnitOfWork } from '@mf/shared-kernel';

import { PreviewNotFoundError } from '../../../domain/errors/preview-not-found.error.js';
import { UpdateConflictError } from '../../../domain/errors/update-conflict.error.js';
import { ImportRun } from '../../../domain/model/import-run.aggregate.js';
import type { ImportRunRepository } from '../../../domain/repositories/import-run.repository.js';
import type { UploadPreviewRepository } from '../../../domain/repositories/upload-preview.repository.js';
import type { IdGenerator } from '../../ports/id-generator.port.js';
import {
  type LabeledImportRunTask,
  type PlannedImportSource,
  planUpdateTasks,
} from './import-run-task.js';
import type { StartImportRunCommand } from './start-import-run.command.js';

export interface StartedImportRun {
  readonly runId: string;
  /** Entregue a `ProcessImportRunUseCase`, que roda em segundo plano. */
  readonly sources: readonly PlannedImportSource[];
}

export interface StartImportRunDependencies {
  readonly runs: ImportRunRepository;
  readonly previews: UploadPreviewRepository;
  readonly ids: IdGenerator;
  readonly unitOfWork: UnitOfWork;
  readonly clock: Clock;
}

/** DL-01 e DL-02: cria a execução e devolve o ID antes de qualquer download. */
export class StartImportRunUseCase {
  constructor(private readonly deps: StartImportRunDependencies) {}

  execute(command: StartImportRunCommand): Promise<Result<StartedImportRun>> {
    // Na mesma transação: duas chamadas simultâneas não passam juntas pela checagem.
    return this.deps.unitOfWork.run(async () => {
      const [running] = await this.deps.runs.findRunning();
      if (running) return err(new UpdateConflictError(running.id));
      const tasks = await this.tasksOf(command);
      if (!tasks.ok) return tasks;
      return ok(await this.startRun(tasks.value));
    });
  }

  private async tasksOf(
    command: StartImportRunCommand,
  ): Promise<Result<readonly LabeledImportRunTask[]>> {
    if (command.kind === 'update') {
      return ok(planUpdateTasks(command.groups, this.deps.clock.today()));
    }
    const tasks: LabeledImportRunTask[] = [];
    for (const previewId of command.previewIds) {
      const preview = await this.deps.previews.findById(previewId);
      if (!preview || preview.isExpiredAt(this.deps.clock.now())) {
        return err(new PreviewNotFoundError(previewId));
      }
      tasks.push({ label: preview.fileName, task: { kind: 'upload', previewId } });
    }
    return ok(tasks);
  }

  private async startRun(tasks: readonly LabeledImportRunTask[]): Promise<StartedImportRun> {
    const runId = this.deps.ids.next();
    const sources = tasks.map((task, index) => ({
      ...task,
      // A ordem dos IDs é a ordem das fontes na tela.
      sourceId: `${runId}-${String(index).padStart(3, '0')}`,
    }));
    const run = ImportRun.start({
      id: runId,
      startedAt: this.deps.clock.now(),
      sources: sources.map(({ sourceId, label }) => ({ id: sourceId, source: label })),
    });
    await this.deps.runs.save(run);
    return { runId, sources };
  }
}
