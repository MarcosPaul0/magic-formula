import { Module } from '@nestjs/common';

import type { Clock } from '@mf/shared-kernel';

import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service.js';
import { CLOCK } from '../../shared/shared.tokens.js';
import type { FundamentalsProvider } from './application/ports/fundamentals-provider.port.js';
import type { ScreeningLogger } from './application/ports/screening-logger.port.js';
import type { Stopwatch } from './application/ports/stopwatch.port.js';
import { GetUniverseHandler } from './application/queries/get-universe/get-universe.handler.js';
import type { ScreeningParametersRepository } from './domain/repositories/screening-parameters.repository.js';
import {
  fundamentalsProviderBinding,
  FundamentalsSourceModule,
} from './infrastructure/adapters/market-data-fundamentals.binding.js';
import { NestScreeningLogger } from './infrastructure/adapters/nest-screening-logger.adapter.js';
import { PerformanceStopwatch } from './infrastructure/adapters/performance-stopwatch.adapter.js';
import { PrismaScreeningParametersRepository } from './infrastructure/persistence/prisma-screening-parameters.repository.js';
import { UniverseController } from './presentation/http/universe.controller.js';
import {
  FUNDAMENTALS_PROVIDER,
  SCREENING_LOGGER,
  SCREENING_PARAMETERS_REPOSITORY,
  STOPWATCH,
} from './screening.tokens.js';

/** Composição do contexto: a application não conhece o Nest (architecture.md). */
@Module({
  imports: [FundamentalsSourceModule],
  controllers: [UniverseController],
  providers: [
    {
      provide: SCREENING_PARAMETERS_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaScreeningParametersRepository(prisma),
      inject: [PrismaService],
    },
    fundamentalsProviderBinding,
    { provide: SCREENING_LOGGER, useFactory: () => new NestScreeningLogger() },
    { provide: STOPWATCH, useFactory: () => new PerformanceStopwatch() },
    {
      provide: GetUniverseHandler,
      useFactory: (
        fundamentals: FundamentalsProvider,
        parameters: ScreeningParametersRepository,
        clock: Clock,
        logger: ScreeningLogger,
        stopwatch: Stopwatch,
      ) => new GetUniverseHandler({ fundamentals, parameters, clock, logger, stopwatch }),
      inject: [
        FUNDAMENTALS_PROVIDER,
        SCREENING_PARAMETERS_REPOSITORY,
        CLOCK,
        SCREENING_LOGGER,
        STOPWATCH,
      ],
    },
  ],
})
export class ScreeningModule {}
