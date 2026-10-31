import { Controller, Get, Query } from '@nestjs/common';

import { UniverseQuerySchema, type UniverseResponse } from '@mf/contracts';
import { LocalDate } from '@mf/shared-kernel';

import { resultToHttp } from '../../../../shared/presentation/http/result-to-http.js';
import { ZodValidationPipe } from '../../../../shared/presentation/http/zod-validation.pipe.js';
import { GetUniverseHandler } from '../../application/queries/get-universe/get-universe.handler.js';
import { toUniverseResponse } from './presenters/universe.presenter.js';

/** RF-UNI-04. */
@Controller('universe')
export class UniverseController {
  constructor(private readonly getUniverse: GetUniverseHandler) {}

  @Get()
  async read(
    @Query(new ZodValidationPipe(UniverseQuerySchema))
    query: {
      readonly asOf?: string | undefined;
    },
  ): Promise<UniverseResponse> {
    const asOf = query.asOf === undefined ? undefined : resultToHttp(LocalDate.parse(query.asOf));
    return toUniverseResponse(resultToHttp(await this.getUniverse.execute({ asOf })));
  }
}
