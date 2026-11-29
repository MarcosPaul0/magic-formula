import { Module } from '@nestjs/common';

import type { Clock, DomainEventPublisher, UnitOfWork } from '@mf/shared-kernel';

import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service.js';
import { CLOCK, DOMAIN_EVENT_PUBLISHER, UNIT_OF_WORK } from '../../shared/shared.tokens.js';
import { MarketDataFacade, MarketDataModule } from '../market-data/index.js';
import type { ContentHasher } from './application/ports/content-hasher.port.js';
import type { FundamentalsProvider } from './application/ports/fundamentals-provider.port.js';
import type { IdGenerator } from './application/ports/id-generator.port.js';
import type { RankingExporter } from './application/ports/ranking-exporter.port.js';
import type { RankingSnapshotReader } from './application/ports/ranking-snapshot-reader.port.js';
import type { ScreeningLogger } from './application/ports/screening-logger.port.js';
import type { Stopwatch } from './application/ports/stopwatch.port.js';
import { CompareRankingSnapshotsHandler } from './application/queries/compare-ranking-snapshots/compare-ranking-snapshots.handler.js';
import { ExportRankingHandler } from './application/queries/export-ranking/export-ranking.handler.js';
import { GetCompanyCalculationHandler } from './application/queries/get-company-calculation/get-company-calculation.handler.js';
import { GetPositionHistoryHandler } from './application/queries/get-position-history/get-position-history.handler.js';
import { GetRankingSnapshotHandler } from './application/queries/get-ranking-snapshot/get-ranking-snapshot.handler.js';
import { GetScreeningParametersHandler } from './application/queries/get-screening-parameters/get-screening-parameters.handler.js';
import { GetUniverseHandler } from './application/queries/get-universe/get-universe.handler.js';
import { ListRankingSnapshotsHandler } from './application/queries/list-ranking-snapshots/list-ranking-snapshots.handler.js';
import { CalculateRankingUseCase } from './application/use-cases/calculate-ranking/calculate-ranking.use-case.js';
import { RestoreScreeningParametersUseCase } from './application/use-cases/restore-screening-parameters/restore-screening-parameters.use-case.js';
import { SaveScreeningParametersUseCase } from './application/use-cases/save-screening-parameters/save-screening-parameters.use-case.js';
import type { RankingSnapshotRepository } from './domain/repositories/ranking-snapshot.repository.js';
import type { ScreeningParametersRepository } from './domain/repositories/screening-parameters.repository.js';
import { MarketDataFundamentalsAdapter } from './infrastructure/adapters/market-data-fundamentals.adapter.js';
import { NestScreeningLogger } from './infrastructure/adapters/nest-screening-logger.adapter.js';
import { PerformanceStopwatch } from './infrastructure/adapters/performance-stopwatch.adapter.js';
import { Sha256ContentHasher } from './infrastructure/adapters/sha256-content-hasher.adapter.js';
import { UuidIdGenerator } from './infrastructure/adapters/uuid-id-generator.adapter.js';
import { CsvRankingExporter } from './infrastructure/exporters/csv-ranking.exporter.js';
import { RankingFileExporter } from './infrastructure/exporters/ranking-file.exporter.js';
import { XlsxRankingExporter } from './infrastructure/exporters/xlsx-ranking.exporter.js';
import { PrismaRankingSnapshotReader } from './infrastructure/persistence/prisma-ranking-snapshot.reader.js';
import { PrismaRankingSnapshotRepository } from './infrastructure/persistence/prisma-ranking-snapshot.repository.js';
import { PrismaScreeningParametersRepository } from './infrastructure/persistence/prisma-screening-parameters.repository.js';
import { RankedCompaniesController } from './presentation/http/ranked-companies.controller.js';
import { RankingSnapshotsController } from './presentation/http/ranking-snapshots.controller.js';
import { ScreeningParametersController } from './presentation/http/screening-parameters.controller.js';
import { UniverseController } from './presentation/http/universe.controller.js';
import { ScreeningFacade } from './screening.facade.js';
import {
  CONTENT_HASHER,
  FUNDAMENTALS_PROVIDER,
  ID_GENERATOR,
  RANKING_EXPORTER,
  RANKING_SNAPSHOT_READER,
  RANKING_SNAPSHOT_REPOSITORY,
  SCREENING_LOGGER,
  SCREENING_PARAMETERS_REPOSITORY,
  STOPWATCH,
} from './screening.tokens.js';

/** Queries que só leem os snapshots guardados: todas recebem o reader. */
const SNAPSHOT_QUERIES = [
  ListRankingSnapshotsHandler,
  GetRankingSnapshotHandler,
  GetCompanyCalculationHandler,
  GetPositionHistoryHandler,
  CompareRankingSnapshotsHandler,
].map((handler) => ({
  provide: handler,
  useFactory: (reader: RankingSnapshotReader) => new handler(reader),
  inject: [RANKING_SNAPSHOT_READER],
}));

/** Composição do contexto: a application não conhece o Nest (architecture.md). */
@Module({
  imports: [MarketDataModule],
  controllers: [
    ScreeningParametersController,
    UniverseController,
    RankingSnapshotsController,
    RankedCompaniesController,
  ],
  providers: [
    {
      provide: SCREENING_PARAMETERS_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaScreeningParametersRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: RANKING_SNAPSHOT_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaRankingSnapshotRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: RANKING_SNAPSHOT_READER,
      useFactory: (prisma: PrismaService) => new PrismaRankingSnapshotReader(prisma),
      inject: [PrismaService],
    },
    {
      provide: FUNDAMENTALS_PROVIDER,
      useFactory: (facade: MarketDataFacade) => new MarketDataFundamentalsAdapter(facade),
      inject: [MarketDataFacade],
    },
    { provide: SCREENING_LOGGER, useFactory: () => new NestScreeningLogger() },
    { provide: STOPWATCH, useFactory: () => new PerformanceStopwatch() },
    { provide: CONTENT_HASHER, useFactory: () => new Sha256ContentHasher() },
    { provide: ID_GENERATOR, useFactory: () => new UuidIdGenerator() },
    {
      provide: RANKING_EXPORTER,
      useFactory: () =>
        new RankingFileExporter({ csv: new CsvRankingExporter(), xlsx: new XlsxRankingExporter() }),
    },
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
    {
      provide: CalculateRankingUseCase,
      useFactory: (
        fundamentals: FundamentalsProvider,
        parameters: ScreeningParametersRepository,
        snapshots: RankingSnapshotRepository,
        hasher: ContentHasher,
        ids: IdGenerator,
        clock: Clock,
        unitOfWork: UnitOfWork,
        events: DomainEventPublisher,
        logger: ScreeningLogger,
        stopwatch: Stopwatch,
      ) =>
        new CalculateRankingUseCase({
          fundamentals,
          parameters,
          snapshots,
          hasher,
          ids,
          clock,
          unitOfWork,
          events,
          logger,
          stopwatch,
        }),
      inject: [
        FUNDAMENTALS_PROVIDER,
        SCREENING_PARAMETERS_REPOSITORY,
        RANKING_SNAPSHOT_REPOSITORY,
        CONTENT_HASHER,
        ID_GENERATOR,
        CLOCK,
        UNIT_OF_WORK,
        DOMAIN_EVENT_PUBLISHER,
        SCREENING_LOGGER,
        STOPWATCH,
      ],
    },
    ...SNAPSHOT_QUERIES,
    {
      provide: ExportRankingHandler,
      useFactory: (reader: RankingSnapshotReader, exporter: RankingExporter) =>
        new ExportRankingHandler(reader, exporter),
      inject: [RANKING_SNAPSHOT_READER, RANKING_EXPORTER],
    },
    {
      provide: ScreeningFacade,
      useFactory: (
        calculateRanking: CalculateRankingUseCase,
        reader: RankingSnapshotReader,
        fundamentals: FundamentalsProvider,
      ) => new ScreeningFacade(calculateRanking, reader, fundamentals),
      inject: [CalculateRankingUseCase, RANKING_SNAPSHOT_READER, FUNDAMENTALS_PROVIDER],
    },
  ],
  exports: [ScreeningFacade],
})
export class ScreeningModule {}
