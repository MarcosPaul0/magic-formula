import { Controller, Get, Param, Post } from '@nestjs/common';

import { type TrancheDto, TrancheNumberParamSchema } from '@mf/contracts';

import { resultToHttp } from '../../../../shared/presentation/http/result-to-http.js';
import { ZodValidationPipe } from '../../../../shared/presentation/http/zod-validation.pipe.js';
import { GetTrancheHandler } from '../../application/queries/get-tranche/get-tranche.handler.js';
import { GenerateTrancheRecommendationUseCase } from '../../application/use-cases/generate-tranche-recommendation/generate-tranche-recommendation.use-case.js';
import { toTrancheDto } from './presenters/tranche.presenter.js';

/** RF-CAR-03: o lote e a sua recomendação. */
@Controller('portfolio-plan/tranches')
export class TranchesController {
  constructor(
    private readonly getTranche: GetTrancheHandler,
    private readonly generateRecommendation: GenerateTrancheRecommendationUseCase,
  ) {}

  @Get(':n')
  async read(
    @Param('n', new ZodValidationPipe(TrancheNumberParamSchema)) trancheNumber: number,
  ): Promise<TrancheDto> {
    return toTrancheDto(resultToHttp(await this.getTranche.execute({ trancheNumber })));
  }

  /** REC-01, REC-13: 201 com o lote recomendado; REC-10 → 422, REC-11 → 409. */
  @Post(':n/recommendation')
  async recommend(
    @Param('n', new ZodValidationPipe(TrancheNumberParamSchema)) trancheNumber: number,
  ): Promise<TrancheDto> {
    resultToHttp(await this.generateRecommendation.execute({ trancheNumber }));
    return this.read(trancheNumber);
  }
}
