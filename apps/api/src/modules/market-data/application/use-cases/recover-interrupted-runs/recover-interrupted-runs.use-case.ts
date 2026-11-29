import type { Clock } from '@mf/shared-kernel';

import type { ImportRunRepository } from '../../../domain/repositories/import-run.repository.js';

/** DL-11: no boot, nada mais processa uma execução em `RUNNING`; ela não pode travar a próxima. */
export class RecoverInterruptedRunsUseCase {
  constructor(
    private readonly runs: ImportRunRepository,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<number> {
    const interrupted = await this.runs.findRunning();
    for (const run of interrupted) {
      const failed = run.failInterrupted(this.clock.now());
      if (!failed.ok) throw failed.error;
      await this.runs.save(run);
    }
    return interrupted.length;
  }
}
