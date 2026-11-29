import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';

import {
  type AddB3HolidayRequest,
  AddB3HolidayRequestSchema,
  B3HolidayDateParamSchema,
  type B3HolidayDto,
  type B3HolidaysQuery,
  B3HolidaysQuerySchema,
} from '@mf/contracts';

import { resultToHttp } from '../../../../shared/presentation/http/result-to-http.js';
import { ZodValidationPipe } from '../../../../shared/presentation/http/zod-validation.pipe.js';
import { ListB3HolidaysHandler } from '../../application/queries/list-b3-holidays/list-b3-holidays.handler.js';
import { AddB3HolidayUseCase } from '../../application/use-cases/add-b3-holiday/add-b3-holiday.use-case.js';
import { RemoveB3HolidayUseCase } from '../../application/use-cases/remove-b3-holiday/remove-b3-holiday.use-case.js';
import { toB3HolidayDto } from './presenters/b3-holidays.presenter.js';

/** RF-CFG-02. */
@Controller('b3-holidays')
export class B3HolidaysController {
  constructor(
    private readonly listHolidays: ListB3HolidaysHandler,
    private readonly addHoliday: AddB3HolidayUseCase,
    private readonly removeHoliday: RemoveB3HolidayUseCase,
  ) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(B3HolidaysQuerySchema)) query: B3HolidaysQuery,
  ): Promise<B3HolidayDto[]> {
    return (await this.listHolidays.execute(query)).map(toB3HolidayDto);
  }

  @Post()
  async add(
    @Body(new ZodValidationPipe(AddB3HolidayRequestSchema)) body: AddB3HolidayRequest,
  ): Promise<B3HolidayDto> {
    return toB3HolidayDto(resultToHttp(await this.addHoliday.execute(body)));
  }

  @Delete(':date')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('date', new ZodValidationPipe(B3HolidayDateParamSchema)) date: string,
  ): Promise<void> {
    resultToHttp(await this.removeHoliday.execute({ date }));
  }
}
