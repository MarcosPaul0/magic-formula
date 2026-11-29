import { Controller, Get, Query } from '@nestjs/common';

import {
  DataImportHistoryQuerySchema,
  type DataImportHistoryResponse,
  type DataStatusResponse,
} from '@mf/contracts';

import { ZodValidationPipe } from '../../../../shared/presentation/http/zod-validation.pipe.js';
import { GetDataStatusHandler } from '../../application/queries/get-data-status/get-data-status.handler.js';
import { ListDataImportsHandler } from '../../application/queries/list-data-imports/list-data-imports.handler.js';
import {
  toDataImportHistoryResponse,
  toDataStatusResponse,
} from './presenters/data-imports.presenter.js';

/** RF-ING-09. */
@Controller('data-imports')
export class DataImportsController {
  constructor(
    private readonly getDataStatus: GetDataStatusHandler,
    private readonly listDataImports: ListDataImportsHandler,
  ) {}

  @Get('status')
  async status(): Promise<DataStatusResponse> {
    return toDataStatusResponse(await this.getDataStatus.execute());
  }

  @Get()
  async history(
    @Query(new ZodValidationPipe(DataImportHistoryQuerySchema)) query: { readonly page: number },
  ): Promise<DataImportHistoryResponse> {
    return toDataImportHistoryResponse(await this.listDataImports.execute(query));
  }
}
