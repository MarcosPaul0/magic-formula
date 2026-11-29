import { type Decimal, type LocalDate, ValueObject } from '@mf/shared-kernel';

export type BenchmarkName = 'CDI' | 'IBOVESPA';

export interface BenchmarkPointProps {
  readonly benchmark: BenchmarkName;
  readonly date: LocalDate;
  /** CDI: fração diária (`0.00050788`). Ibovespa: fechamento em pontos. */
  readonly value: Decimal;
}

export class BenchmarkPoint extends ValueObject<BenchmarkPointProps> {
  private constructor(props: BenchmarkPointProps) {
    super(props);
  }

  static of(props: BenchmarkPointProps): BenchmarkPoint {
    return new BenchmarkPoint(props);
  }

  get benchmark(): BenchmarkName {
    return this.props.benchmark;
  }

  get date(): LocalDate {
    return this.props.date;
  }

  get value(): Decimal {
    return this.props.value;
  }
}
