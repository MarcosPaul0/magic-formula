import type { OnApplicationBootstrap } from '@nestjs/common';

import type { RecoverInterruptedRunsUseCase } from '../../application/use-cases/recover-interrupted-runs/recover-interrupted-runs.use-case.js';

/** DL-11: roda sempre, ligado ou não o agendamento. */
export class MarketDataBootJob implements OnApplicationBootstrap {
  constructor(private readonly recoverInterruptedRuns: RecoverInterruptedRunsUseCase) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.recoverInterruptedRuns.execute();
  }
}
