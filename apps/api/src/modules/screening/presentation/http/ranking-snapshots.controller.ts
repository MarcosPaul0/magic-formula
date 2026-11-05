import { Body, Controller, Get, HttpStatus, Param, Post, Res } from '@nestjs/common';
import type { Response } from 'express';

import {
  type CalculateRankingRequest,
  CalculateRankingRequestSchema,
  type RankingSnapshotDto,
  type RankingSnapshotSummaryDto,
} from '@mf/contracts';
import { LocalDate } from '@mf/shared-kernel';

import { resultToHttp } from '../../../../shared/presentation/http/result-to-http.js';
import { ZodValidationPipe } from '../../../../shared/presentation/http/zod-validation.pipe.js';
import { GetRankingSnapshotHandler } from '../../application/queries/get-ranking-snapshot/get-ranking-snapshot.handler.js';
import { ListRankingSnapshotsHandler } from '../../application/queries/list-ranking-snapshots/list-ranking-snapshots.handler.js';
import { CalculateRankingUseCase } from '../../application/use-cases/calculate-ranking/calculate-ranking.use-case.js';
import {
  toRankingSnapshotDto,
  toRankingSnapshotSummaryDto,
} from './presenters/ranking-snapshot.presenter.js';

/** RF-RNK-03: só cria e lê; não há rota que altere ou apague um snapshot (SNP-07). */
@Controller('ranking-snapshots')
export class RankingSnapshotsController {
  constructor(
    private readonly calculateRanking: CalculateRankingUseCase,
    private readonly listSnapshots: ListRankingSnapshotsHandler,
    private readonly getSnapshot: GetRankingSnapshotHandler,
  ) {}

  /** SNP-05, SNP-06: 201 para um snapshot novo, 200 para o reaproveitado. */
  @Post()
  async calculate(
    @Body(new ZodValidationPipe(CalculateRankingRequestSchema.optional()))
    body: CalculateRankingRequest | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<RankingSnapshotDto> {
    const asOf = body?.asOf === undefined ? undefined : resultToHttp(LocalDate.parse(body.asOf));
    const { snapshotId, isReused } = resultToHttp(await this.calculateRanking.execute({ asOf }));
    const snapshot = resultToHttp(await this.getSnapshot.execute({ snapshotId }));
    response.status(isReused ? HttpStatus.OK : HttpStatus.CREATED);
    return toRankingSnapshotDto(snapshot);
  }

  @Get()
  async list(): Promise<RankingSnapshotSummaryDto[]> {
    return (await this.listSnapshots.execute()).map(toRankingSnapshotSummaryDto);
  }

  /** WEB-01; declarada antes de `:id`. */
  @Get('latest')
  async latest(): Promise<RankingSnapshotDto> {
    return toRankingSnapshotDto(resultToHttp(await this.getSnapshot.execute({})));
  }

  @Get(':id')
  async read(@Param('id') snapshotId: string): Promise<RankingSnapshotDto> {
    return toRankingSnapshotDto(resultToHttp(await this.getSnapshot.execute({ snapshotId })));
  }
}
