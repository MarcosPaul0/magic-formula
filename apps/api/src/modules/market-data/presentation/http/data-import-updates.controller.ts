import { Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';

import type { ImportRunResponse, ImportRunStartedResponse } from '@mf/contracts';

import { resultToHttp } from '../../../../shared/presentation/http/result-to-http.js';
import { GetImportRunHandler } from '../../application/queries/get-import-run/get-import-run.handler.js';
import { LaunchImportRunUseCase } from '../../application/use-cases/launch-import-run/launch-import-run.use-case.js';
import { ALL_UPDATE_SOURCE_GROUPS } from '../../application/use-cases/start-import-run/import-run-task.js';
import { toImportRunResponse } from './presenters/import-run.presenter.js';

/** RF-ING-01: botão "Atualizar dados"; a tela acompanha pela rota de execução. */
@Controller('data-imports')
export class DataImportUpdatesController {
  constructor(
    private readonly launchImportRun: LaunchImportRunUseCase,
    private readonly getImportRun: GetImportRunHandler,
  ) {}

  /** DL-01 e DL-02. */
  @Post('updates')
  @HttpCode(HttpStatus.ACCEPTED)
  async startUpdate(): Promise<ImportRunStartedResponse> {
    return resultToHttp(
      await this.launchImportRun.execute({ kind: 'update', groups: ALL_UPDATE_SOURCE_GROUPS }),
    );
  }

  @Get('runs/:runId')
  async findRun(@Param('runId') runId: string): Promise<ImportRunResponse> {
    return toImportRunResponse(resultToHttp(await this.getImportRun.execute(runId)));
  }
}
