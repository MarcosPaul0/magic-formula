import { Logger } from '@nestjs/common';

import type {
  ImportEndLogEntry,
  ImportLogEntry,
  ImportLogger,
  ImportRunCrashEntry,
  ScheduledUpdateSkipEntry,
} from '../../application/ports/import-logger.port.js';

/** Objeto em vez de texto: o `nestjs-pino` grava os campos como JSON (REL-08). */
export class NestImportLogger implements ImportLogger {
  private readonly logger = new Logger('MarketDataImport');

  importStarted(entry: ImportLogEntry): void {
    this.logger.log({ msg: 'importação iniciada', ...entry });
  }

  importEnded(entry: ImportEndLogEntry): void {
    const line = { msg: 'importação encerrada', ...entry };
    if (entry.result === 'FAILED') this.logger.error(line);
    else this.logger.log(line);
  }

  importRunCrashed(entry: ImportRunCrashEntry): void {
    this.logger.error({ msg: 'execução de importação abortada', ...entry });
  }

  scheduledUpdateSkipped(entry: ScheduledUpdateSkipEntry): void {
    this.logger.warn({ msg: 'atualização agendada ignorada', ...entry });
  }
}
