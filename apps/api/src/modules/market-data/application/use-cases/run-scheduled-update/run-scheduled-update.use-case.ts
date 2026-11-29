import type { Clock, LocalDate } from '@mf/shared-kernel';

import { CvmDeadlineCalendar } from '../../../domain/policies/cvm-deadline.calendar.js';
import type { ImportLogger } from '../../ports/import-logger.port.js';
import type { LaunchImportRunUseCase } from '../launch-import-run/launch-import-run.use-case.js';
import type { UpdateSourceGroup } from '../start-import-run/import-run-task.js';

/** SCH-01 e SCH-02: `cvm-window` é o reforço diário nos 15 dias depois de cada prazo CVM. */
export type ScheduledUpdate = 'quotes' | 'cdi' | 'cvm' | 'cvm-window';

const GROUP_OF: Readonly<Record<ScheduledUpdate, UpdateSourceGroup>> = {
  quotes: 'quotes',
  cdi: 'cdi',
  cvm: 'cvm',
  'cvm-window': 'cvm',
};

const ALREADY_RAN_TODAY = 'Os arquivos da CVM já foram atualizados hoje.';

export interface RunScheduledUpdateDependencies {
  readonly launch: Pick<LaunchImportRunUseCase, 'execute'>;
  readonly clock: Pick<Clock, 'today'>;
  readonly logger: Pick<ImportLogger, 'scheduledUpdateSkipped'>;
}

/** RF-ING-10: decide se o disparo do relógio vira uma execução. */
export class RunScheduledUpdateUseCase {
  private lastCvmRunDate: LocalDate | undefined;

  constructor(private readonly deps: RunScheduledUpdateDependencies) {}

  async execute(update: ScheduledUpdate): Promise<void> {
    const today = this.deps.clock.today();
    if (update === 'cvm-window' && !CvmDeadlineCalendar.isWithinRefreshWindow(today)) return;
    if (GROUP_OF[update] !== 'cvm') {
      await this.launch(update);
      return;
    }
    await this.launchCvmOncePerDay(update, today);
  }

  /** No sábado da janela os dois crons disparam às 06h: só um pode virar execução. */
  private async launchCvmOncePerDay(update: ScheduledUpdate, today: LocalDate): Promise<void> {
    if (this.lastCvmRunDate?.equals(today)) {
      this.deps.logger.scheduledUpdateSkipped({ update, reason: ALREADY_RAN_TODAY });
      return;
    }
    const previousRunDate = this.lastCvmRunDate;
    this.lastCvmRunDate = today;
    const hasStarted = await this.launch(update);
    if (!hasStarted) this.lastCvmRunDate = previousRunDate;
  }

  /** SCH-06: a recusa vira log; o próximo disparo tenta de novo. */
  private async launch(update: ScheduledUpdate): Promise<boolean> {
    const launched = await this.deps.launch.execute({
      kind: 'update',
      groups: [GROUP_OF[update]],
    });
    if (launched.ok) return true;
    this.deps.logger.scheduledUpdateSkipped({ update, reason: launched.error.message });
    return false;
  }
}
