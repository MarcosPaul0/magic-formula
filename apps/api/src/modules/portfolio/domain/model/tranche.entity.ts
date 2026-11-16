import { type Decimal, Entity, type LocalDate } from '@mf/shared-kernel';

import type { BusinessDayCalendar } from '../value-objects/business-day-calendar.vo.js';
import type { TrancheRecommendation } from '../value-objects/tranche-recommendation.vo.js';

/** SCH-10: Pendente, Recomendado ou Comprado (BUY-07). */
export type TrancheStatus = 'PENDING' | 'RECOMMENDED' | 'PURCHASED';

export interface TrancheProps {
  /** 1..L */
  readonly number: number;
  readonly size: number;
  readonly capital: Decimal;
  /** startDate + i × k meses, antes do ajuste para dia útil. */
  readonly baseDate: LocalDate;
  readonly recommendation: TrancheRecommendation | undefined;
}

/** RF-CAR-02: lote do plano; imutável, o agregado troca a instância a cada mudança. */
export class Tranche extends Entity<number> {
  private constructor(private readonly props: TrancheProps) {
    super(props.number);
  }

  static restore(props: TrancheProps): Tranche {
    return new Tranche(props);
  }

  get number(): number {
    return this.props.number;
  }

  get size(): number {
    return this.props.size;
  }

  get capital(): Decimal {
    return this.props.capital;
  }

  get baseDate(): LocalDate {
    return this.props.baseDate;
  }

  get recommendation(): TrancheRecommendation | undefined {
    return this.props.recommendation;
  }

  /** HOL-06: data gravada na recomendação; sem ela, ajustada na leitura. */
  scheduledDate(calendar: BusinessDayCalendar): LocalDate {
    return (
      this.props.recommendation?.adjustedDate ??
      calendar.nextBusinessDayOnOrAfter(this.props.baseDate)
    );
  }

  get status(): TrancheStatus {
    if (!this.props.recommendation) return 'PENDING';
    return this.props.recommendation.isResolved ? 'PURCHASED' : 'RECOMMENDED';
  }

  withRecommendation(recommendation: TrancheRecommendation): Tranche {
    return new Tranche({ ...this.props, recommendation });
  }
}
