import type { LocalDate } from '@mf/shared-kernel';

import { weekdaysBetween } from '../services/weekdays-between.service.js';
import { CvmDeadlineCalendar } from './cvm-deadline.calendar.js';

/** REG-03 (RF-ING-09 CA1): sem feriados até a E4, conta dias de segunda a sexta. */
const MAX_WEEKDAYS_WITHOUT_QUOTES = 5;

export interface DataFreshnessInput {
  readonly today: LocalDate;
  readonly lastSession: LocalDate | undefined;
  readonly lastStatementImportDate: LocalDate | undefined;
}

export interface DataFreshness {
  readonly isQuotesStale: boolean;
  readonly isStatementsStale: boolean;
}

function areQuotesStale({ today, lastSession }: DataFreshnessInput): boolean {
  if (!lastSession) return false;
  return weekdaysBetween(lastSession, today).length > MAX_WEEKDAYS_WITHOUT_QUOTES;
}

function areStatementsStale({ today, lastStatementImportDate }: DataFreshnessInput): boolean {
  const deadline = CvmDeadlineCalendar.latestPassedDeadline(today);
  return !lastStatementImportDate?.isAfter(deadline);
}

export const DataFreshnessPolicy = {
  /** Base sem cotação não é "cotação velha": a tela mostra o estado vazio (REG-05). */
  evaluate(input: DataFreshnessInput): DataFreshness {
    return {
      isQuotesStale: areQuotesStale(input),
      isStatementsStale: areStatementsStale(input),
    };
  },
};
