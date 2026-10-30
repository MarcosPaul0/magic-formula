import { type Decimal, type LocalDate, ValueObject } from '@mf/shared-kernel';

export type StatementScope = 'CONSOLIDATED' | 'INDIVIDUAL';

/** Ordem do exercício na CVM: período corrente ou comparativo (03 §2.1). */
export type StatementPeriodOrder = 'LATEST' | 'PREVIOUS';

export interface StatementLineProps {
  readonly scope: StatementScope;
  /** Código opaco: a lista de contas e o seu significado ficam só na ACL. */
  readonly accountCode: string;
  readonly periodOrder: StatementPeriodOrder;
  readonly periodStart: LocalDate;
  readonly periodEnd: LocalDate;
  readonly description: string;
  /** STM-02: sempre em reais, já sem a escala da CVM. */
  readonly value: Decimal;
}

export class StatementLine extends ValueObject<StatementLineProps> {
  private constructor(props: StatementLineProps) {
    super(props);
  }

  static of(props: StatementLineProps): StatementLine {
    return new StatementLine(props);
  }

  get scope(): StatementScope {
    return this.props.scope;
  }

  get accountCode(): string {
    return this.props.accountCode;
  }

  get periodOrder(): StatementPeriodOrder {
    return this.props.periodOrder;
  }

  get periodStart(): LocalDate {
    return this.props.periodStart;
  }

  get periodEnd(): LocalDate {
    return this.props.periodEnd;
  }

  get description(): string {
    return this.props.description;
  }

  get value(): Decimal {
    return this.props.value;
  }
}
