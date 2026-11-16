import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';

import {
  type CreatePortfolioPlanRequest,
  CreatePortfolioPlanRequestSchema,
  type PortfolioPlanDto,
} from '@mf/contracts';
import { Decimal, LocalDate } from '@mf/shared-kernel';

import { resultToHttp } from '../../../../shared/presentation/http/result-to-http.js';
import { ZodValidationPipe } from '../../../../shared/presentation/http/zod-validation.pipe.js';
import { GetPortfolioPlanHandler } from '../../application/queries/get-portfolio-plan/get-portfolio-plan.handler.js';
import type { CreatePortfolioPlanCommand } from '../../application/use-cases/create-portfolio-plan/create-portfolio-plan.command.js';
import { CreatePortfolioPlanUseCase } from '../../application/use-cases/create-portfolio-plan/create-portfolio-plan.use-case.js';
import { DeletePortfolioPlanUseCase } from '../../application/use-cases/delete-portfolio-plan/delete-portfolio-plan.use-case.js';
import { toPortfolioPlanDto } from './presenters/portfolio-plan.presenter.js';

function toCommand(body: CreatePortfolioPlanRequest): CreatePortfolioPlanCommand {
  return {
    ...body,
    totalCapital: resultToHttp(Decimal.fromString(body.totalCapital)),
    additionalContributionPerReplacement: resultToHttp(
      Decimal.fromString(body.additionalContributionPerReplacement),
    ),
    startDate:
      body.startDate === undefined ? undefined : resultToHttp(LocalDate.parse(body.startDate)),
  };
}

/** RF-CAR-01: um plano só na E4a, então a rota é singular (design.md). */
@Controller('portfolio-plan')
export class PortfolioPlanController {
  constructor(
    private readonly createPlan: CreatePortfolioPlanUseCase,
    private readonly deletePlan: DeletePortfolioPlanUseCase,
    private readonly getPlan: GetPortfolioPlanHandler,
  ) {}

  /** PLN-14: 404 quando ainda não há plano. */
  @Get()
  async read(): Promise<PortfolioPlanDto> {
    return toPortfolioPlanDto(resultToHttp(await this.getPlan.execute()));
  }

  /** PLN-03 a PLN-06, PLN-09 → 422; PLN-11 → 409. */
  @Post()
  async create(
    @Body(new ZodValidationPipe(CreatePortfolioPlanRequestSchema)) body: CreatePortfolioPlanRequest,
  ): Promise<PortfolioPlanDto> {
    resultToHttp(await this.createPlan.execute(toCommand(body)));
    return this.read();
  }

  /** PLN-12; PLN-13 → 409. */
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(): Promise<void> {
    resultToHttp(await this.deletePlan.execute());
  }
}
