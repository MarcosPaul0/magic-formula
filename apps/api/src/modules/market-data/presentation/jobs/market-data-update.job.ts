import { Logger, type OnApplicationBootstrap } from '@nestjs/common';
import type { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';

import type { Env } from '../../../../config/env.schema.js';
import type {
  RunScheduledUpdateUseCase,
  ScheduledUpdate,
} from '../../application/use-cases/run-scheduled-update/run-scheduled-update.use-case.js';

/** SCH-01. */
const SCHEDULE_TIME_ZONE = 'America/Sao_Paulo';

export type MarketDataScheduleEnv = Pick<
  Env,
  | 'MARKET_DATA_SCHEDULE_ENABLED'
  | 'MARKET_DATA_QUOTES_CRON'
  | 'MARKET_DATA_CDI_CRON'
  | 'MARKET_DATA_CVM_CRON'
  | 'MARKET_DATA_CVM_WINDOW_CRON'
>;

export const cronJobNameOf = (update: ScheduledUpdate): string => `market-data.${update}`;

/** RF-ING-10: `@Cron` não lê a expressão do env; por isso os jobs nascem no boot (design). */
export class MarketDataUpdateJob implements OnApplicationBootstrap {
  private readonly logger = new Logger(MarketDataUpdateJob.name);

  constructor(
    private readonly registry: Pick<SchedulerRegistry, 'addCronJob'>,
    private readonly runScheduledUpdate: Pick<RunScheduledUpdateUseCase, 'execute'>,
    private readonly env: MarketDataScheduleEnv,
  ) {}

  onApplicationBootstrap(): void {
    // SCH-03.
    if (!this.env.MARKET_DATA_SCHEDULE_ENABLED) return;
    this.register('quotes', this.env.MARKET_DATA_QUOTES_CRON);
    this.register('cdi', this.env.MARKET_DATA_CDI_CRON);
    this.register('cvm', this.env.MARKET_DATA_CVM_CRON);
    this.register('cvm-window', this.env.MARKET_DATA_CVM_WINDOW_CRON);
  }

  private register(update: ScheduledUpdate, cronTime: string): void {
    const job = CronJob.from({
      cronTime,
      timeZone: SCHEDULE_TIME_ZONE,
      start: true,
      onTick: () => {
        this.fire(update);
      },
    });
    this.registry.addCronJob(cronJobNameOf(update), job);
  }

  private fire(update: ScheduledUpdate): void {
    void this.runScheduledUpdate.execute(update).catch((error: unknown) => {
      this.logger.error({ msg: 'falha no disparo agendado', update, error: String(error) });
    });
  }
}
