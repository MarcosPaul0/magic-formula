import { Controller, Get, Param, Res, StreamableFile } from '@nestjs/common';
import type { Response } from 'express';

import { TrancheNumberParamSchema } from '@mf/contracts';

import { resultToHttp } from '../../../../shared/presentation/http/result-to-http.js';
import { ZodValidationPipe } from '../../../../shared/presentation/http/zod-validation.pipe.js';
import { ExportTranchePurchasesHandler } from '../../application/queries/export-tranche-purchases/export-tranche-purchases.handler.js';
import type { TranchePurchasesFormat } from '../../application/queries/export-tranche-purchases/export-tranche-purchases.query.js';

const trancheNumberPipe = new ZodValidationPipe(TrancheNumberParamSchema);

/** RF-EXP-02: `lote-<n>-<AAAA-MM-DD>.<formato>`; lote sem recomendação → 404 (EXP-04). */
@Controller('portfolio-plan/tranches')
export class TrancheExportsController {
  constructor(private readonly exportPurchases: ExportTranchePurchasesHandler) {}

  @Get(':n/purchases.csv')
  csv(
    @Param('n', trancheNumberPipe) trancheNumber: number,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    return this.download({ trancheNumber, format: 'csv' }, response);
  }

  @Get(':n/purchases.pdf')
  pdf(
    @Param('n', trancheNumberPipe) trancheNumber: number,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    return this.download({ trancheNumber, format: 'pdf' }, response);
  }

  private async download(
    query: { readonly trancheNumber: number; readonly format: TranchePurchasesFormat },
    response: Response,
  ): Promise<StreamableFile> {
    const file = resultToHttp(await this.exportPurchases.execute(query));
    response.setHeader('Content-Type', file.contentType);
    response.setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`);
    return new StreamableFile(file.content);
  }
}
