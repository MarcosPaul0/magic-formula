import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import type { Response } from 'express';

import {
  type CalculateRankingRequest,
  CalculateRankingRequestSchema,
  type RankingComparisonDto,
  type RankingComparisonQuery,
  RankingComparisonQuerySchema,
  type RankingExportQuery,
  RankingExportQuerySchema,
  type RankingSnapshotDto,
  type RankingSnapshotSummaryDto,
} from '@mf/contracts';
import { LocalDate } from '@mf/shared-kernel';

import { resultToHttp } from '../../../../shared/presentation/http/result-to-http.js';
import { ZodValidationPipe } from '../../../../shared/presentation/http/zod-validation.pipe.js';
import { CompareRankingSnapshotsHandler } from '../../application/queries/compare-ranking-snapshots/compare-ranking-snapshots.handler.js';
import { ExportRankingHandler } from '../../application/queries/export-ranking/export-ranking.handler.js';
import { GetRankingSnapshotHandler } from '../../application/queries/get-ranking-snapshot/get-ranking-snapshot.handler.js';
import { ListRankingSnapshotsHandler } from '../../application/queries/list-ranking-snapshots/list-ranking-snapshots.handler.js';
import { CalculateRankingUseCase } from '../../application/use-cases/calculate-ranking/calculate-ranking.use-case.js';
import { toRankingComparisonDto } from './presenters/ranking-comparison.presenter.js';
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
    private readonly compareSnapshots: CompareRankingSnapshotsHandler,
    private readonly exportRanking: ExportRankingHandler,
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

  /** CMP-06, CMP-07: a comparação é calculada aqui, não na tela; declarada antes de `:id`. */
  @Get('compare')
  async compare(
    @Query(new ZodValidationPipe(RankingComparisonQuerySchema)) query: RankingComparisonQuery,
  ): Promise<RankingComparisonDto> {
    return toRankingComparisonDto(resultToHttp(await this.compareSnapshots.execute(query)));
  }

  @Get(':id')
  async read(@Param('id') snapshotId: string): Promise<RankingSnapshotDto> {
    return toRankingSnapshotDto(resultToHttp(await this.getSnapshot.execute({ snapshotId })));
  }

  /** EXP-01, EXP-02: download com `ranking-AAAA-MM-DD.<formato>`; outro formato responde 400 (EXP-08). */
  @Get(':id/export')
  async export(
    @Param('id') snapshotId: string,
    @Query(new ZodValidationPipe(RankingExportQuerySchema)) query: RankingExportQuery,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const file = resultToHttp(
      await this.exportRanking.execute({ snapshotId, format: query.format }),
    );
    response.setHeader('Content-Type', file.contentType);
    response.setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`);
    return new StreamableFile(file.content);
  }
}
