import { Controller, Get, Param } from '@nestjs/common';

import type { CompanyCalculationDto, PositionHistoryEntryDto } from '@mf/contracts';

import { resultToHttp } from '../../../../shared/presentation/http/result-to-http.js';
import { GetCompanyCalculationHandler } from '../../application/queries/get-company-calculation/get-company-calculation.handler.js';
import { GetPositionHistoryHandler } from '../../application/queries/get-position-history/get-position-history.handler.js';
import { toPositionHistoryDto } from './presenters/position-history.presenter.js';
import { toCompanyCalculationDto } from './presenters/ranking-snapshot.presenter.js';

/** RF-IND-05 e RF-RNK-04: a memória de cálculo de uma empresa e a sua posição em cada snapshot. */
@Controller()
export class RankedCompaniesController {
  constructor(
    private readonly getCalculation: GetCompanyCalculationHandler,
    private readonly getHistory: GetPositionHistoryHandler,
  ) {}

  /** DET-06: sem snapshot escolhido, vale o mais recente; declarada antes de `:id`. */
  @Get('ranking-snapshots/latest/companies/:ticker')
  async latestCompany(@Param('ticker') ticker: string): Promise<CompanyCalculationDto> {
    return toCompanyCalculationDto(resultToHttp(await this.getCalculation.execute({ ticker })));
  }

  /** DET-05, DET-08. */
  @Get('ranking-snapshots/:id/companies/:ticker')
  async company(
    @Param('id') snapshotId: string,
    @Param('ticker') ticker: string,
  ): Promise<CompanyCalculationDto> {
    return toCompanyCalculationDto(
      resultToHttp(await this.getCalculation.execute({ ticker, snapshotId })),
    );
  }

  /** HIS-01..03. */
  @Get('ranked-companies/:ticker/history')
  async history(@Param('ticker') ticker: string): Promise<PositionHistoryEntryDto[]> {
    return toPositionHistoryDto(await this.getHistory.execute({ ticker }));
  }
}
