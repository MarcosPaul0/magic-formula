import { Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';

import type { PurgeExpiredPreviewsUseCase } from '../../application/use-cases/purge-expired-previews/purge-expired-previews.use-case.js';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * UPL-12: limpeza interna, sem rede, que roda no boot e uma vez por dia. Não é um cron do
 * `SchedulerRegistry`: `MARKET_DATA_SCHEDULE_ENABLED=false` não pode deixar prévias acumulando.
 */
export class PreviewPurgeJob implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(PreviewPurgeJob.name);
  private timer: NodeJS.Timeout | undefined;

  constructor(private readonly purgeExpiredPreviews: PurgeExpiredPreviewsUseCase) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.purgeExpiredPreviews.execute();
    this.timer = setInterval(() => {
      void this.purgeExpiredPreviews.execute().catch((error: unknown) => {
        this.logger.error({ msg: 'falha ao apagar prévias expiradas', error: String(error) });
      });
    }, ONE_DAY_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }
}
