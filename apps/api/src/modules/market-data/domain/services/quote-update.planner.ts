import type { LocalDate } from '@mf/shared-kernel';

import { weekdaysBetween } from './weekdays-between.service.js';

export type QuoteUpdatePlan =
  | { readonly kind: 'yearly'; readonly year: number }
  | { readonly kind: 'daily'; readonly days: readonly LocalDate[] };

/** RF-ING-04 CA2: base vazia baixa o ano corrente (COT-07); depois, cada dia útil novo (COT-08). */
export const QuoteUpdatePlanner = {
  plan(lastSession: LocalDate | undefined, today: LocalDate): QuoteUpdatePlan {
    if (!lastSession) return { kind: 'yearly', year: today.year };
    return { kind: 'daily', days: weekdaysBetween(lastSession, today) };
  },
};
