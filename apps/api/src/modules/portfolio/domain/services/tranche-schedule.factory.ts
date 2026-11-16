import { Decimal, type LocalDate } from '@mf/shared-kernel';

import type { PlanSettings } from '../value-objects/plan-settings.vo.js';

/** Lote planejado antes do ajuste para dia útil: o calendário ajusta `baseDate` na leitura. */
export interface TrancheTemplate {
  /** 1..L */
  readonly number: number;
  readonly size: number;
  readonly capital: Decimal;
  readonly baseDate: LocalDate;
}

/** RF-CAR-02, 03 §4.2, livro p. 103–104 (Passos 4 e 5). */
export const TrancheScheduleFactory = {
  build(settings: PlanSettings): readonly TrancheTemplate[] {
    const sizes = distributeSizes(settings.targetPortfolioSize, settings.trancheCount);
    return sizes.map((size, index) => ({
      number: index + 1,
      size,
      capital: trancheCapital(settings, size),
      // SCH-03: startDate + i × k meses; `plusMonths` limita o dia ao fim do mês.
      baseDate: settings.startDate.plusMonths(index * settings.trancheIntervalMonths),
    }));
  },
};

/** SCH-02: diferença máxima de 1 entre os lotes, maiores primeiro. */
function distributeSizes(total: number, count: number): readonly number[] {
  const smallest = Math.floor(total / count);
  const largerCount = total % count;
  return Array.from({ length: count }, (_, index) =>
    index < largerCount ? smallest + 1 : smallest,
  );
}

/** SCH-04: capital_total × tamanho_i / N, sem arredondar. */
function trancheCapital(settings: PlanSettings, size: number): Decimal {
  const capital = settings.totalCapital
    .times(Decimal.fromInteger(size))
    .dividedBy(Decimal.fromInteger(settings.targetPortfolioSize));
  // N ≥ 20 (PLN-03): divisão por zero aqui é bug.
  if (!capital.ok) throw capital.error;
  return capital.value;
}
