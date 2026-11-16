import { Module } from '@nestjs/common';

import type { Clock, UnitOfWork } from '@mf/shared-kernel';

import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service.js';
import { CLOCK, UNIT_OF_WORK } from '../../shared/shared.tokens.js';
import { MarketDataFacade, MarketDataModule } from '../market-data/index.js';
import { ScreeningFacade, ScreeningModule } from '../screening/index.js';
import type { HolidayCalendarProvider } from './application/ports/holiday-calendar-provider.port.js';
import type { IdGenerator } from './application/ports/id-generator.port.js';
import type { RankingProvider } from './application/ports/ranking-provider.port.js';
import { GetPortfolioPlanHandler } from './application/queries/get-portfolio-plan/get-portfolio-plan.handler.js';
import { GetTrancheHandler } from './application/queries/get-tranche/get-tranche.handler.js';
import { CreatePortfolioPlanUseCase } from './application/use-cases/create-portfolio-plan/create-portfolio-plan.use-case.js';
import { DeletePortfolioPlanUseCase } from './application/use-cases/delete-portfolio-plan/delete-portfolio-plan.use-case.js';
import { GenerateTrancheRecommendationUseCase } from './application/use-cases/generate-tranche-recommendation/generate-tranche-recommendation.use-case.js';
import type { PortfolioPlanRepository } from './domain/repositories/portfolio-plan.repository.js';
import { MarketDataHolidayCalendarAdapter } from './infrastructure/adapters/market-data-holiday-calendar.adapter.js';
import { ScreeningRankingProviderAdapter } from './infrastructure/adapters/screening-ranking-provider.adapter.js';
import { UuidIdGenerator } from './infrastructure/adapters/uuid-id-generator.adapter.js';
import { PrismaPortfolioPlanRepository } from './infrastructure/persistence/prisma-portfolio-plan.repository.js';
import {
  HOLIDAY_CALENDAR_PROVIDER,
  PORTFOLIO_ID_GENERATOR,
  PORTFOLIO_PLAN_REPOSITORY,
  RANKING_PROVIDER,
} from './portfolio.tokens.js';
import { PortfolioPlanController } from './presentation/http/portfolio-plan.controller.js';
import { TranchesController } from './presentation/http/tranches.controller.js';

/** Composição do contexto: a application não conhece o Nest (architecture.md). */
@Module({
  imports: [MarketDataModule, ScreeningModule],
  controllers: [PortfolioPlanController, TranchesController],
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
  ],
})
export class PortfolioModule {}
