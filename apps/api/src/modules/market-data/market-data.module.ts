import { join } from 'node:path';

import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { ScheduleModule, SchedulerRegistry } from '@nestjs/schedule';

import type { Clock, UnitOfWork } from '@mf/shared-kernel';

import type { Env } from '../../config/env.schema.js';
import type { FileStorage } from '../../shared/infrastructure/files/file-storage.js';
import type { HttpDownloader } from '../../shared/infrastructure/http/http-downloader.js';
import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service.js';
import { CLOCK, FILE_STORAGE, HTTP_DOWNLOADER, UNIT_OF_WORK } from '../../shared/shared.tokens.js';
import type { DataImportHistoryReader } from './application/ports/data-import-history-reader.port.js';
import type { DataStatusReader } from './application/ports/data-status-reader.port.js';
import type { FileHasher } from './application/ports/file-hasher.port.js';
import type { FileTypeDetector } from './application/ports/file-type-detector.port.js';
import type { FundamentalsReader } from './application/ports/fundamentals-reader.port.js';
import type { IdGenerator } from './application/ports/id-generator.port.js';
import type { ImportLogger } from './application/ports/import-logger.port.js';
import type { SourceFileProvider } from './application/ports/source-file-provider.port.js';
import type { UploadFileStore } from './application/ports/upload-file-store.port.js';
import { GetB3HolidaysBetweenHandler } from './application/queries/get-b3-holidays-between/get-b3-holidays-between.handler.js';
import { GetDataStatusHandler } from './application/queries/get-data-status/get-data-status.handler.js';
import { GetFundamentalsAsOfHandler } from './application/queries/get-fundamentals-as-of/get-fundamentals-as-of.handler.js';
import { GetImportRunHandler } from './application/queries/get-import-run/get-import-run.handler.js';
import { ListB3HolidaysHandler } from './application/queries/list-b3-holidays/list-b3-holidays.handler.js';
import { ListDataImportsHandler } from './application/queries/list-data-imports/list-data-imports.handler.js';
import { AddB3HolidayUseCase } from './application/use-cases/add-b3-holiday/add-b3-holiday.use-case.js';
import { DiscardUploadUseCase } from './application/use-cases/discard-upload/discard-upload.use-case.js';
import { ImportFileUseCase } from './application/use-cases/import-file/import-file.use-case.js';
import {
  createImportPipelines,
  type ImportPipelines,
} from './application/use-cases/import-file/import-pipeline.js';
import { LaunchImportRunUseCase } from './application/use-cases/launch-import-run/launch-import-run.use-case.js';
import { PreviewUploadUseCase } from './application/use-cases/preview-upload/preview-upload.use-case.js';
import { ProcessImportRunUseCase } from './application/use-cases/process-import-run/process-import-run.use-case.js';
import { PurgeExpiredPreviewsUseCase } from './application/use-cases/purge-expired-previews/purge-expired-previews.use-case.js';
import { RecoverInterruptedRunsUseCase } from './application/use-cases/recover-interrupted-runs/recover-interrupted-runs.use-case.js';
import { RemoveB3HolidayUseCase } from './application/use-cases/remove-b3-holiday/remove-b3-holiday.use-case.js';
import { RunScheduledUpdateUseCase } from './application/use-cases/run-scheduled-update/run-scheduled-update.use-case.js';
import { StartImportRunUseCase } from './application/use-cases/start-import-run/start-import-run.use-case.js';
import type { B3HolidayRepository } from './domain/repositories/b3-holiday.repository.js';
import type { DataImportRepository } from './domain/repositories/data-import.repository.js';
import type { DownloadValidatorRepository } from './domain/repositories/download-validator.repository.js';
import type { FinancialStatementRepository } from './domain/repositories/financial-statement.repository.js';
import type { ImportRunRepository } from './domain/repositories/import-run.repository.js';
import type { MarketRecordsRepository } from './domain/repositories/market-records.repository.js';
import type { UploadPreviewRepository } from './domain/repositories/upload-preview.repository.js';
import { NestImportLogger } from './infrastructure/adapters/nest-import-logger.adapter.js';
import { PreviewFileStore } from './infrastructure/adapters/preview-file-store.adapter.js';
import { Sha256FileHasher } from './infrastructure/adapters/sha256-file-hasher.adapter.js';
import { UuidIdGenerator } from './infrastructure/adapters/uuid-id-generator.adapter.js';
import { CotahistParser } from './infrastructure/gateways/b3/cotahist.parser.js';
import { IbovespaParser } from './infrastructure/gateways/b3/ibovespa.parser.js';
import { SectorClassificationParser } from './infrastructure/gateways/b3/sector-classification.parser.js';
import { SgsCdiTranslator } from './infrastructure/gateways/bcb/sgs-cdi.translator.js';
import { CvmCompanyParser } from './infrastructure/gateways/cvm/cvm-company.parser.js';
import { CvmStatementParser } from './infrastructure/gateways/cvm/cvm-statement.parser.js';
import { FcaTickerParser } from './infrastructure/gateways/cvm/fca-ticker.parser.js';
import { FCA_TICKER_CORRECTIONS } from './infrastructure/gateways/cvm/fca-ticker-corrections.js';
import { OfficialFileTypeDetector } from './infrastructure/gateways/file-type.detector.js';
import {
  OFFICIAL_SOURCE_BASE_URLS,
  OfficialSourceFileProvider,
  type SourceBaseUrls,
} from './infrastructure/gateways/source-file.provider.js';
import { PrismaB3HolidayRepository } from './infrastructure/persistence/prisma-b3-holiday.repository.js';
import { PrismaDataImportRepository } from './infrastructure/persistence/prisma-data-import.repository.js';
import { PrismaDataImportHistoryReader } from './infrastructure/persistence/prisma-data-import-history.reader.js';
import { PrismaDataStatusReader } from './infrastructure/persistence/prisma-data-status.reader.js';
import { PrismaDownloadValidatorRepository } from './infrastructure/persistence/prisma-download-validator.repository.js';
import { PrismaFinancialStatementRepository } from './infrastructure/persistence/prisma-financial-statement.repository.js';
import { PrismaFundamentalsReader } from './infrastructure/persistence/prisma-fundamentals.reader.js';
import { PrismaImportRunRepository } from './infrastructure/persistence/prisma-import-run.repository.js';
import { PrismaMarketRecordsRepository } from './infrastructure/persistence/prisma-market-records.repository.js';
import { PrismaUploadPreviewRepository } from './infrastructure/persistence/prisma-upload-preview.repository.js';
import { MarketDataFacade } from './market-data.facade.js';
import {
  B3_HOLIDAY_REPOSITORY,
  DATA_IMPORT_HISTORY_READER,
  DATA_IMPORT_REPOSITORY,
  DATA_STATUS_READER,
  DOWNLOAD_VALIDATOR_REPOSITORY,
  FILE_HASHER,
  FILE_TYPE_DETECTOR,
  FINANCIAL_STATEMENT_REPOSITORY,
  FUNDAMENTALS_READER,
  ID_GENERATOR,
  IMPORT_LOGGER,
  IMPORT_PIPELINES,
  IMPORT_RUN_REPOSITORY,
  MARKET_RECORDS_REPOSITORY,
  SOURCE_BASE_URLS,
  SOURCE_FILE_PROVIDER,
  UPLOAD_FILE_STORE,
  UPLOAD_PREVIEW_REPOSITORY,
} from './market-data.tokens.js';
import { B3HolidaysController } from './presentation/http/b3-holidays.controller.js';
import { DataImportUpdatesController } from './presentation/http/data-import-updates.controller.js';
import { DataImportUploadsController } from './presentation/http/data-import-uploads.controller.js';
import { DataImportsController } from './presentation/http/data-imports.controller.js';
import { UPLOAD_MAX_BYTES } from './presentation/http/upload-too-large.filter.js';
import { MarketDataBootJob } from './presentation/jobs/market-data-boot.job.js';
import { MarketDataUpdateJob } from './presentation/jobs/market-data-update.job.js';
import { PreviewPurgeJob } from './presentation/jobs/preview-purge.job.js';

const repositoryProviders = [
  [FINANCIAL_STATEMENT_REPOSITORY, PrismaFinancialStatementRepository],
  [MARKET_RECORDS_REPOSITORY, PrismaMarketRecordsRepository],
  [DATA_IMPORT_REPOSITORY, PrismaDataImportRepository],
  [IMPORT_RUN_REPOSITORY, PrismaImportRunRepository],
  [DOWNLOAD_VALIDATOR_REPOSITORY, PrismaDownloadValidatorRepository],
  [UPLOAD_PREVIEW_REPOSITORY, PrismaUploadPreviewRepository],
  [B3_HOLIDAY_REPOSITORY, PrismaB3HolidayRepository],
  [DATA_STATUS_READER, PrismaDataStatusReader],
  [DATA_IMPORT_HISTORY_READER, PrismaDataImportHistoryReader],
  [FUNDAMENTALS_READER, PrismaFundamentalsReader],
] as const;

/** Composição do contexto: a application não conhece o Nest (architecture.md). */
@Module({
  imports: [
    ScheduleModule.forRoot(),
    // UPL-08: disco, nunca memória: o upload pode ter centenas de MB.
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        dest: join(config.get('RAW_DATA_DIR', { infer: true }), 'uploads-tmp'),
        limits: { fileSize: UPLOAD_MAX_BYTES },
        // Workaround: sem isto o busboy reduz `..` a vazio e o multer some com o arquivo; o nome é
        // tratado em `UploadFileName` (UPL-14).
        preservePath: true,
      }),
    }),
  ],
  controllers: [
    DataImportUpdatesController,
    DataImportUploadsController,
    DataImportsController,
    B3HolidaysController,
  ],
  providers: [
    ...repositoryProviders.map(([provide, Repository]) => ({
      provide,
      useFactory: (prisma: PrismaService) => new Repository(prisma),
      inject: [PrismaService],
    })),
    { provide: FILE_HASHER, useFactory: () => new Sha256FileHasher() },
    { provide: FILE_TYPE_DETECTOR, useFactory: () => new OfficialFileTypeDetector() },
    { provide: ID_GENERATOR, useFactory: () => new UuidIdGenerator() },
    { provide: IMPORT_LOGGER, useFactory: () => new NestImportLogger() },
    {
      provide: UPLOAD_FILE_STORE,
      useFactory: (config: ConfigService<Env, true>) =>
        new PreviewFileStore(join(config.get('RAW_DATA_DIR', { infer: true }), 'previews')),
      inject: [ConfigService],
    },
    { provide: SOURCE_BASE_URLS, useValue: OFFICIAL_SOURCE_BASE_URLS },
    {
      provide: SOURCE_FILE_PROVIDER,
      useFactory: (
        downloader: HttpDownloader,
        validators: DownloadValidatorRepository,
        baseUrls: SourceBaseUrls,
      ) => new OfficialSourceFileProvider({ downloader, validators, baseUrls }),
      inject: [HTTP_DOWNLOADER, DOWNLOAD_VALIDATOR_REPOSITORY, SOURCE_BASE_URLS],
    },
    {
      provide: IMPORT_PIPELINES,
      useFactory: (statements: FinancialStatementRepository, records: MarketRecordsRepository) =>
        createImportPipelines(
          {
            companies: new CvmCompanyParser(),
            tickers: new FcaTickerParser(),
            statements: new CvmStatementParser(),
            quotes: new CotahistParser(),
            ibovespa: new IbovespaParser(),
            cdi: new SgsCdiTranslator(),
            sectors: new SectorClassificationParser(),
          },
          { statements, records },
        ),
      inject: [FINANCIAL_STATEMENT_REPOSITORY, MARKET_RECORDS_REPOSITORY],
    },
    {
      provide: ImportFileUseCase,
      useFactory: (
        pipelines: ImportPipelines,
        imports: DataImportRepository,
        hasher: FileHasher,
        ids: IdGenerator,
        unitOfWork: UnitOfWork,
        clock: Clock,
        logger: ImportLogger,
      ) => new ImportFileUseCase({ pipelines, imports, hasher, ids, unitOfWork, clock, logger }),
      inject: [
        IMPORT_PIPELINES,
        DATA_IMPORT_REPOSITORY,
        FILE_HASHER,
        ID_GENERATOR,
        UNIT_OF_WORK,
        CLOCK,
        IMPORT_LOGGER,
      ],
    },
    {
      provide: StartImportRunUseCase,
      useFactory: (
        runs: ImportRunRepository,
        previews: UploadPreviewRepository,
        ids: IdGenerator,
        unitOfWork: UnitOfWork,
        clock: Clock,
      ) => new StartImportRunUseCase({ runs, previews, ids, unitOfWork, clock }),
      inject: [IMPORT_RUN_REPOSITORY, UPLOAD_PREVIEW_REPOSITORY, ID_GENERATOR, UNIT_OF_WORK, CLOCK],
    },
    {
      provide: ProcessImportRunUseCase,
      useFactory: (
        runs: ImportRunRepository,
        importFile: ImportFileUseCase,
        provider: SourceFileProvider,
        rawFiles: FileStorage,
        records: MarketRecordsRepository,
        previews: UploadPreviewRepository,
        uploadFiles: UploadFileStore,
        clock: Clock,
      ) =>
        new ProcessImportRunUseCase({
          runs,
          importFile,
          provider,
          rawFiles,
          records,
          previews,
          uploadFiles,
          clock,
        }),
      inject: [
        IMPORT_RUN_REPOSITORY,
        ImportFileUseCase,
        SOURCE_FILE_PROVIDER,
        FILE_STORAGE,
        MARKET_RECORDS_REPOSITORY,
        UPLOAD_PREVIEW_REPOSITORY,
        UPLOAD_FILE_STORE,
        CLOCK,
      ],
    },
    {
      provide: LaunchImportRunUseCase,
      useFactory: (
        start: StartImportRunUseCase,
        process: ProcessImportRunUseCase,
        logger: ImportLogger,
        runs: ImportRunRepository,
        clock: Clock,
      ) => new LaunchImportRunUseCase({ start, process, logger, runs, clock }),
      inject: [
        StartImportRunUseCase,
        ProcessImportRunUseCase,
        IMPORT_LOGGER,
        IMPORT_RUN_REPOSITORY,
        CLOCK,
      ],
    },
    {
      provide: GetImportRunHandler,
      useFactory: (runs: ImportRunRepository) => new GetImportRunHandler(runs),
      inject: [IMPORT_RUN_REPOSITORY],
    },
    {
      provide: GetDataStatusHandler,
      useFactory: (reader: DataStatusReader, clock: Clock) =>
        new GetDataStatusHandler(reader, clock),
      inject: [DATA_STATUS_READER, CLOCK],
    },
    {
      provide: ListDataImportsHandler,
      useFactory: (reader: DataImportHistoryReader) => new ListDataImportsHandler(reader),
      inject: [DATA_IMPORT_HISTORY_READER],
    },
    {
      provide: GetFundamentalsAsOfHandler,
      useFactory: (reader: FundamentalsReader) =>
        new GetFundamentalsAsOfHandler(reader, FCA_TICKER_CORRECTIONS),
      inject: [FUNDAMENTALS_READER],
    },
    {
      provide: ListB3HolidaysHandler,
      useFactory: (holidays: B3HolidayRepository) => new ListB3HolidaysHandler(holidays),
      inject: [B3_HOLIDAY_REPOSITORY],
    },
    {
      provide: GetB3HolidaysBetweenHandler,
      useFactory: (holidays: B3HolidayRepository) => new GetB3HolidaysBetweenHandler(holidays),
      inject: [B3_HOLIDAY_REPOSITORY],
    },
    {
      provide: AddB3HolidayUseCase,
      useFactory: (holidays: B3HolidayRepository, unitOfWork: UnitOfWork) =>
        new AddB3HolidayUseCase(holidays, unitOfWork),
      inject: [B3_HOLIDAY_REPOSITORY, UNIT_OF_WORK],
    },
    {
      provide: RemoveB3HolidayUseCase,
      useFactory: (holidays: B3HolidayRepository, unitOfWork: UnitOfWork) =>
        new RemoveB3HolidayUseCase(holidays, unitOfWork),
      inject: [B3_HOLIDAY_REPOSITORY, UNIT_OF_WORK],
    },
    {
      provide: MarketDataFacade,
      useFactory: (
        fundamentals: GetFundamentalsAsOfHandler,
        reader: FundamentalsReader,
        holidays: GetB3HolidaysBetweenHandler,
      ) => new MarketDataFacade(fundamentals, reader, holidays),
      inject: [GetFundamentalsAsOfHandler, FUNDAMENTALS_READER, GetB3HolidaysBetweenHandler],
    },
    {
      provide: RecoverInterruptedRunsUseCase,
      useFactory: (runs: ImportRunRepository, clock: Clock) =>
        new RecoverInterruptedRunsUseCase(runs, clock),
      inject: [IMPORT_RUN_REPOSITORY, CLOCK],
    },
    {
      provide: PreviewUploadUseCase,
      useFactory: (
        previews: UploadPreviewRepository,
        uploadFiles: UploadFileStore,
        detector: FileTypeDetector,
        pipelines: ImportPipelines,
        ids: IdGenerator,
        clock: Clock,
      ) => new PreviewUploadUseCase({ previews, uploadFiles, detector, pipelines, ids, clock }),
      inject: [
        UPLOAD_PREVIEW_REPOSITORY,
        UPLOAD_FILE_STORE,
        FILE_TYPE_DETECTOR,
        IMPORT_PIPELINES,
        ID_GENERATOR,
        CLOCK,
      ],
    },
    {
      provide: DiscardUploadUseCase,
      useFactory: (previews: UploadPreviewRepository, uploadFiles: UploadFileStore) =>
        new DiscardUploadUseCase(previews, uploadFiles),
      inject: [UPLOAD_PREVIEW_REPOSITORY, UPLOAD_FILE_STORE],
    },
    {
      provide: PurgeExpiredPreviewsUseCase,
      useFactory: (previews: UploadPreviewRepository, uploadFiles: UploadFileStore, clock: Clock) =>
        new PurgeExpiredPreviewsUseCase(previews, uploadFiles, clock),
      inject: [UPLOAD_PREVIEW_REPOSITORY, UPLOAD_FILE_STORE, CLOCK],
    },
    {
      provide: PreviewPurgeJob,
      useFactory: (purge: PurgeExpiredPreviewsUseCase) => new PreviewPurgeJob(purge),
      inject: [PurgeExpiredPreviewsUseCase],
    },
    {
      provide: RunScheduledUpdateUseCase,
      useFactory: (launch: LaunchImportRunUseCase, clock: Clock, logger: ImportLogger) =>
        new RunScheduledUpdateUseCase({ launch, clock, logger }),
      inject: [LaunchImportRunUseCase, CLOCK, IMPORT_LOGGER],
    },
    {
      provide: MarketDataUpdateJob,
      useFactory: (
        registry: SchedulerRegistry,
        runScheduledUpdate: RunScheduledUpdateUseCase,
        config: ConfigService<Env, true>,
      ) =>
        new MarketDataUpdateJob(registry, runScheduledUpdate, {
          MARKET_DATA_SCHEDULE_ENABLED: config.get('MARKET_DATA_SCHEDULE_ENABLED', { infer: true }),
          MARKET_DATA_QUOTES_CRON: config.get('MARKET_DATA_QUOTES_CRON', { infer: true }),
          MARKET_DATA_CDI_CRON: config.get('MARKET_DATA_CDI_CRON', { infer: true }),
          MARKET_DATA_CVM_CRON: config.get('MARKET_DATA_CVM_CRON', { infer: true }),
          MARKET_DATA_CVM_WINDOW_CRON: config.get('MARKET_DATA_CVM_WINDOW_CRON', { infer: true }),
        }),
      inject: [SchedulerRegistry, RunScheduledUpdateUseCase, ConfigService],
    },
    {
      provide: MarketDataBootJob,
      useFactory: (recover: RecoverInterruptedRunsUseCase) => new MarketDataBootJob(recover),
      inject: [RecoverInterruptedRunsUseCase],
    },
  ],
  exports: [MarketDataFacade],
})
export class MarketDataModule {}
