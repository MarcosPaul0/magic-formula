import { Body, Controller, Get, HttpCode, HttpStatus, Post, Put } from '@nestjs/common';

import {
  type ScreeningParametersResponse,
  type UpdateScreeningParametersRequest,
  UpdateScreeningParametersRequestSchema,
} from '@mf/contracts';

import { resultToHttp } from '../../../../shared/presentation/http/result-to-http.js';
import { ZodValidationPipe } from '../../../../shared/presentation/http/zod-validation.pipe.js';
import { GetScreeningParametersHandler } from '../../application/queries/get-screening-parameters/get-screening-parameters.handler.js';
import { RestoreScreeningParametersUseCase } from '../../application/use-cases/restore-screening-parameters/restore-screening-parameters.use-case.js';
import { SaveScreeningParametersUseCase } from '../../application/use-cases/save-screening-parameters/save-screening-parameters.use-case.js';
import { toScreeningParametersResponse } from './presenters/screening-parameters.presenter.js';

/** RF-CFG-01. */
@Controller('screening-parameters')
export class ScreeningParametersController {
  constructor(
    private readonly getParameters: GetScreeningParametersHandler,
    private readonly saveParameters: SaveScreeningParametersUseCase,
    private readonly restoreParameters: RestoreScreeningParametersUseCase,
  ) {}

  @Get()
  async read(): Promise<ScreeningParametersResponse> {
    return toScreeningParametersResponse(await this.getParameters.execute());
  }

  @Put()
  async save(
    @Body(new ZodValidationPipe(UpdateScreeningParametersRequestSchema))
    body: UpdateScreeningParametersRequest,
  ): Promise<ScreeningParametersResponse> {
    return toScreeningParametersResponse(resultToHttp(await this.saveParameters.execute(body)));
  }

  @Post('restore-defaults')
  @HttpCode(HttpStatus.OK)
  async restore(): Promise<ScreeningParametersResponse> {
    return toScreeningParametersResponse(await this.restoreParameters.execute());
  }
}
