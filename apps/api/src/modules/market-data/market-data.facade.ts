import { LocalDate } from '@mf/shared-kernel';

import type { FundamentalsReader } from './application/ports/fundamentals-reader.port.js';
import type { GetB3HolidaysBetweenHandler } from './application/queries/get-b3-holidays-between/get-b3-holidays-between.handler.js';
import type { GetFundamentalsAsOfHandler } from './application/queries/get-fundamentals-as-of/get-fundamentals-as-of.handler.js';
import type { CompanyFundamentalsReadModel } from './application/read-models/company-fundamentals.read-model.js';

/** Decimais em `string` e datas em `YYYY-MM-DD`: o consumidor traduz no próprio ACL. */
export type CompanyFundamentals = CompanyFundamentalsReadModel;

export interface FundamentalsAsOfQuery {
  readonly asOf: string;
  readonly liquidityWindowSessions: number;
  /** Pregões em que se procura o último negócio; deve cobrir `maxSessionsWithoutTrade`. */
  readonly lookbackSessions: number;
  readonly maxSessionsWithoutTrade: number;
}

/** Feriados da B3 entre duas datas, inclusive (ADR-0002). */
export interface B3HolidaysBetween {
  /** `YYYY-MM-DD`, em ordem. */
  readonly dates: string[];
  /** Anos do intervalo com algum feriado cadastrado; os demais pulam só fins de semana (HOL-07). */
  readonly yearsWithHolidays: number[];
}

/** Data inválida é bug do chamador, que valida a entrada antes de chegar aqui. */
function parseDate(iso: string): LocalDate {
  const date = LocalDate.parse(iso);
  if (!date.ok) throw date.error;
  return date.value;
}

/** API pública de `market-data`: fundamentos point-in-time (RNF-PRE-03) e feriados da B3. */
export class MarketDataFacade {
  constructor(
    private readonly fundamentals: GetFundamentalsAsOfHandler,
    private readonly reader: FundamentalsReader,
    private readonly holidays: GetB3HolidaysBetweenHandler,
  ) {}

  fundamentalsAsOf(query: FundamentalsAsOfQuery): Promise<readonly CompanyFundamentals[]> {
    return this.fundamentals.execute({ ...query, asOf: parseDate(query.asOf) });
  }

  async lastSessionAsOf(date: string): Promise<string | undefined> {
    return (await this.reader.lastSessionAsOf(parseDate(date)))?.toString();
  }

  async holidaysBetween(from: string, to: string): Promise<B3HolidaysBetween> {
    const { dates, yearsWithHolidays } = await this.holidays.execute({
      from: parseDate(from),
      to: parseDate(to),
    });
    return { dates: [...dates], yearsWithHolidays: [...yearsWithHolidays] };
  }
}
