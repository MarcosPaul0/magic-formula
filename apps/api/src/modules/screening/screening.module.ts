import { Module } from '@nestjs/common';

import type { Clock, UnitOfWork } from '@mf/shared-kernel';

import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service.js';
import { CLOCK, UNIT_OF_WORK } from '../../shared/shared.tokens.js';
import { MarketDataFacade, MarketDataModule } from '../market-data/index.js';
import type { FundamentalsProvider } from './application/ports/fundamentals-provider.port.js';
import type { ScreeningLogger } from './application/ports/screening-logger.port.js';
import type { Stopwatch } from './application/ports/stopwatch.port.js';
import { GetScreeningParametersHandler } from './application/queries/get-screening-parameters/get-screening-parameters.handler.js';
import { GetUniverseHandler } from './application/queries/get-universe/get-universe.handler.js';
import { RestoreScreeningParametersUseCase } from './application/use-cases/restore-screening-parameters/restore-screening-parameters.use-case.js';
import { SaveScreeningParametersUseCase } from './application/use-cases/save-screening-parameters/save-screening-parameters.use-case.js';
import type { ScreeningParametersRepository } from './domain/repositories/screening-parameters.repository.js';
import { MarketDataFundamentalsAdapter } from './infrastructure/adapters/market-data-fundamentals.adapter.js';
import { NestScreeningLogger } from './infrastructure/adapters/nest-screening-logger.adapter.js';
import { PerformanceStopwatch } from './infrastructure/adapters/performance-stopwatch.adapter.js';
import { PrismaScreeningParametersRepository } from './infrastructure/persistence/prisma-screening-parameters.repository.js';
import { ScreeningParametersController } from './presentation/http/screening-parameters.controller.js';
import { UniverseController } from './presentation/http/universe.controller.js';
import {
  FUNDAMENTALS_PROVIDER,
  SCREENING_LOGGER,
  SCREENING_PARAMETERS_REPOSITORY,
  STOPWATCH,
} from './screening.tokens.js';

/** Composição do contexto: a application não conhece o Nest (architecture.md). */
@Module({
  imports: [MarketDataModule],
  controllers: [ScreeningParametersController, UniverseController],
  providers: [
    {
      provide: SCREENING_PARAMETERS_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaScreeningParametersRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: FUNDAMENTALS_PROVIDER,
      useFactory: (facade: MarketDataFacade) => new MarketDataFundamentalsAdapter(facade),
      inject: [MarketDataFacade],
    },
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
    {
      provide: GetScreeningParametersHandler,
      useFactory: (parameters: ScreeningParametersRepository) =>
        new GetScreeningParametersHandler(parameters),
      inject: [SCREENING_PARAMETERS_REPOSITORY],
    },
    {
      provide: SaveScreeningParametersUseCase,
      useFactory: (parameters: ScreeningParametersRepository, unitOfWork: UnitOfWork) =>
        new SaveScreeningParametersUseCase(parameters, unitOfWork),
      inject: [SCREENING_PARAMETERS_REPOSITORY, UNIT_OF_WORK],
    },
    {
      provide: RestoreScreeningParametersUseCase,
      useFactory: (parameters: ScreeningParametersRepository, unitOfWork: UnitOfWork) =>
        new RestoreScreeningParametersUseCase(parameters, unitOfWork),
      inject: [SCREENING_PARAMETERS_REPOSITORY, UNIT_OF_WORK],
    },
  ],
})
export class ScreeningModule {}
