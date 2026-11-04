import { Logger } from '@nestjs/common';

import type {
  RankingCalculatedLogEntry,
  ScreeningLogger,
  UniverseCalculatedLogEntry,
} from '../../application/ports/screening-logger.port.js';

/** Objeto em vez de texto: o `nestjs-pino` grava os campos como JSON (API-10). */
export class NestScreeningLogger implements ScreeningLogger {
  private readonly logger = new Logger('Screening');

  universeCalculated(entry: UniverseCalculatedLogEntry): void {
    this.logger.log({ msg: 'universo calculado', ...entry });
  }

  rankingCalculated(entry: RankingCalculatedLogEntry): void {
    this.logger.log({ msg: 'ranking.calculated', ...entry });
  }
}
