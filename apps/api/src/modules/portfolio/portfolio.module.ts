import { Module } from '@nestjs/common';

import type { Clock, DomainEventPublisher, UnitOfWork } from '@mf/shared-kernel';

import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service.js';
import { CLOCK, DOMAIN_EVENT_PUBLISHER, UNIT_OF_WORK } from '../../shared/shared.tokens.js';
import { MarketDataFacade, MarketDataModule } from '../market-data/index.js';
import { ScreeningFacade, ScreeningModule } from '../screening/index.js';
import type { HolidayCalendarProvider } from './application/ports/holiday-calendar-provider.port.js';
import type { IdGenerator } from './application/ports/id-generator.port.js';
import type { RankingProvider } from './application/ports/ranking-provider.port.js';
import type { TranchePurchasesExporter } from './application/ports/tranche-purchases-exporter.port.js';
import { ExportTranchePurchasesHandler } from './application/queries/export-tranche-purchases/export-tranche-purchases.handler.js';
import { GetPortfolioPlanHandler } from './application/queries/get-portfolio-plan/get-portfolio-plan.handler.js';
import { GetTrancheHandler } from './application/queries/get-tranche/get-tranche.handler.js';
import { AddOffListPurchaseUseCase } from './application/use-cases/add-off-list-purchase/add-off-list-purchase.use-case.js';
import { ConfirmPurchaseUseCase } from './application/use-cases/confirm-purchase/confirm-purchase.use-case.js';
import { ConfirmTrancheAsSuggestedUseCase } from './application/use-cases/confirm-tranche-as-suggested/confirm-tranche-as-suggested.use-case.js';
import { CreatePortfolioPlanUseCase } from './application/use-cases/create-portfolio-plan/create-portfolio-plan.use-case.js';
import { DeletePortfolioPlanUseCase } from './application/use-cases/delete-portfolio-plan/delete-portfolio-plan.use-case.js';
import { EditPurchaseUseCase } from './application/use-cases/edit-purchase/edit-purchase.use-case.js';
import { GenerateTrancheRecommendationUseCase } from './application/use-cases/generate-tranche-recommendation/generate-tranche-recommendation.use-case.js';
import { MarkNotBoughtUseCase } from './application/use-cases/mark-not-bought/mark-not-bought.use-case.js';
import { UseSubstituteUseCase } from './application/use-cases/use-substitute/use-substitute.use-case.js';
import type { PortfolioPlanRepository } from './domain/repositories/portfolio-plan.repository.js';
import { MarketDataHolidayCalendarAdapter } from './infrastructure/adapters/market-data-holiday-calendar.adapter.js';
import { ScreeningRankingProviderAdapter } from './infrastructure/adapters/screening-ranking-provider.adapter.js';
import { UuidIdGenerator } from './infrastructure/adapters/uuid-id-generator.adapter.js';
import { CsvTranchePurchasesExporter } from './infrastructure/exporters/csv-tranche-purchases.exporter.js';
import { PdfTranchePurchasesExporter } from './infrastructure/exporters/pdf-tranche-purchases.exporter.js';
import { PrismaPortfolioPlanRepository } from './infrastructure/persistence/prisma-portfolio-plan.repository.js';
import {
  CSV_TRANCHE_PURCHASES_EXPORTER,
  HOLIDAY_CALENDAR_PROVIDER,
  PDF_TRANCHE_PURCHASES_EXPORTER,
  PORTFOLIO_ID_GENERATOR,
  PORTFOLIO_PLAN_REPOSITORY,
  RANKING_PROVIDER,
} from './portfolio.tokens.js';
import { PortfolioPlanController } from './presentation/http/portfolio-plan.controller.js';
import { PurchasesController } from './presentation/http/purchases.controller.js';
import { TrancheExportsController } from './presentation/http/tranche-exports.controller.js';
import { TranchesController } from './presentation/http/tranches.controller.js';

/** Composição do contexto: a application não conhece o Nest (architecture.md). */
@Module({
  imports: [MarketDataModule, ScreeningModule],
  controllers: [
    PortfolioPlanController,
    TranchesController,
    PurchasesController,
    TrancheExportsController,
  ],
  providers: [
    {
      provide: PORTFOLIO_PLAN_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaPortfolioPlanRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: HOLIDAY_CALENDAR_PROVIDER,
      useFactory: (facade: MarketDataFacade) => new MarketDataHolidayCalendarAdapter(facade),
      inject: [MarketDataFacade],
    },
    {
      provide: RANKING_PROVIDER,
      useFactory: (facade: ScreeningFacade) => new ScreeningRankingProviderAdapter(facade),
      inject: [ScreeningFacade],
    },
    { provide: PORTFOLIO_ID_GENERATOR, useFactory: () => new UuidIdGenerator() },
    {
      provide: CreatePortfolioPlanUseCase,
      useFactory: (
        plans: PortfolioPlanRepository,
        ids: IdGenerator,
        clock: Clock,
        unitOfWork: UnitOfWork,
      ) => new CreatePortfolioPlanUseCase({ plans, ids, clock, unitOfWork }),
      inject: [PORTFOLIO_PLAN_REPOSITORY, PORTFOLIO_ID_GENERATOR, CLOCK, UNIT_OF_WORK],
    },
    {
      provide: DeletePortfolioPlanUseCase,
      useFactory: (plans: PortfolioPlanRepository, unitOfWork: UnitOfWork) =>
        new DeletePortfolioPlanUseCase({ plans, unitOfWork }),
      inject: [PORTFOLIO_PLAN_REPOSITORY, UNIT_OF_WORK],
    },
    {
      provide: GetPortfolioPlanHandler,
      useFactory: (
        plans: PortfolioPlanRepository,
        holidays: HolidayCalendarProvider,
        clock: Clock,
      ) => new GetPortfolioPlanHandler({ plans, holidays, clock }),
      inject: [PORTFOLIO_PLAN_REPOSITORY, HOLIDAY_CALENDAR_PROVIDER, CLOCK],
    },
    {
      provide: GenerateTrancheRecommendationUseCase,
      useFactory: (
        plans: PortfolioPlanRepository,
        holidays: HolidayCalendarProvider,
        rankings: RankingProvider,
        clock: Clock,
        unitOfWork: UnitOfWork,
      ) =>
        new GenerateTrancheRecommendationUseCase({ plans, holidays, rankings, clock, unitOfWork }),
      inject: [
        PORTFOLIO_PLAN_REPOSITORY,
        HOLIDAY_CALENDAR_PROVIDER,
        RANKING_PROVIDER,
        CLOCK,
        UNIT_OF_WORK,
      ],
    },
    {
      provide: GetTrancheHandler,
      useFactory: (
        plans: PortfolioPlanRepository,
        holidays: HolidayCalendarProvider,
        rankings: RankingProvider,
        clock: Clock,
      ) => new GetTrancheHandler({ plans, holidays, rankings, clock }),
      inject: [PORTFOLIO_PLAN_REPOSITORY, HOLIDAY_CALENDAR_PROVIDER, RANKING_PROVIDER, CLOCK],
    },
    {
      provide: ConfirmPurchaseUseCase,
      useFactory: (
        plans: PortfolioPlanRepository,
        holidays: HolidayCalendarProvider,
        ids: IdGenerator,
        clock: Clock,
        unitOfWork: UnitOfWork,
        events: DomainEventPublisher,
      ) => new ConfirmPurchaseUseCase({ plans, holidays, ids, clock, unitOfWork, events }),
      inject: [
        PORTFOLIO_PLAN_REPOSITORY,
        HOLIDAY_CALENDAR_PROVIDER,
        PORTFOLIO_ID_GENERATOR,
        CLOCK,
        UNIT_OF_WORK,
        DOMAIN_EVENT_PUBLISHER,
      ],
    },
    {
      provide: ConfirmTrancheAsSuggestedUseCase,
      useFactory: (
        plans: PortfolioPlanRepository,
        holidays: HolidayCalendarProvider,
        ids: IdGenerator,
        clock: Clock,
        unitOfWork: UnitOfWork,
        events: DomainEventPublisher,
      ) =>
        new ConfirmTrancheAsSuggestedUseCase({ plans, holidays, ids, clock, unitOfWork, events }),
      inject: [
        PORTFOLIO_PLAN_REPOSITORY,
        HOLIDAY_CALENDAR_PROVIDER,
        PORTFOLIO_ID_GENERATOR,
        CLOCK,
        UNIT_OF_WORK,
        DOMAIN_EVENT_PUBLISHER,
      ],
    },
    {
      provide: AddOffListPurchaseUseCase,
      useFactory: (
        plans: PortfolioPlanRepository,
        holidays: HolidayCalendarProvider,
        rankings: RankingProvider,
        ids: IdGenerator,
        clock: Clock,
        unitOfWork: UnitOfWork,
        events: DomainEventPublisher,
      ) =>
        new AddOffListPurchaseUseCase({
          plans,
          holidays,
          rankings,
          ids,
          clock,
          unitOfWork,
          events,
        }),
      inject: [
        PORTFOLIO_PLAN_REPOSITORY,
        HOLIDAY_CALENDAR_PROVIDER,
        RANKING_PROVIDER,
        PORTFOLIO_ID_GENERATOR,
        CLOCK,
        UNIT_OF_WORK,
        DOMAIN_EVENT_PUBLISHER,
      ],
    },
    {
      provide: EditPurchaseUseCase,
      useFactory: (
        plans: PortfolioPlanRepository,
        holidays: HolidayCalendarProvider,
        clock: Clock,
        unitOfWork: UnitOfWork,
      ) => new EditPurchaseUseCase({ plans, holidays, clock, unitOfWork }),
      inject: [PORTFOLIO_PLAN_REPOSITORY, HOLIDAY_CALENDAR_PROVIDER, CLOCK, UNIT_OF_WORK],
    },
    {
      provide: MarkNotBoughtUseCase,
      useFactory: (
        plans: PortfolioPlanRepository,
        rankings: RankingProvider,
        ids: IdGenerator,
        clock: Clock,
        unitOfWork: UnitOfWork,
        events: DomainEventPublisher,
      ) => new MarkNotBoughtUseCase({ plans, rankings, ids, clock, unitOfWork, events }),
      inject: [
        PORTFOLIO_PLAN_REPOSITORY,
        RANKING_PROVIDER,
        PORTFOLIO_ID_GENERATOR,
        CLOCK,
        UNIT_OF_WORK,
        DOMAIN_EVENT_PUBLISHER,
      ],
    },
    {
      provide: UseSubstituteUseCase,
      useFactory: (
        plans: PortfolioPlanRepository,
        rankings: RankingProvider,
        unitOfWork: UnitOfWork,
      ) => new UseSubstituteUseCase({ plans, rankings, unitOfWork }),
      inject: [PORTFOLIO_PLAN_REPOSITORY, RANKING_PROVIDER, UNIT_OF_WORK],
    },
    {
      provide: CSV_TRANCHE_PURCHASES_EXPORTER,
      useFactory: () => new CsvTranchePurchasesExporter(),
    },
    {
      provide: PDF_TRANCHE_PURCHASES_EXPORTER,
      useFactory: () => new PdfTranchePurchasesExporter(),
    },
    {
      provide: ExportTranchePurchasesHandler,
      useFactory: (
        plans: PortfolioPlanRepository,
        csv: TranchePurchasesExporter,
        pdf: TranchePurchasesExporter,
      ) => new ExportTranchePurchasesHandler(plans, { csv, pdf }),
      inject: [
        PORTFOLIO_PLAN_REPOSITORY,
        CSV_TRANCHE_PURCHASES_EXPORTER,
        PDF_TRANCHE_PURCHASES_EXPORTER,
      ],
    },
  ],
})
export class PortfolioModule {}
