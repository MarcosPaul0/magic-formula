import { Entity } from '@mf/shared-kernel';

/** Ação recomendada pulada ("Não comprei", DEV-01) ou compra fora da lista (DEV-04). */
export type DeviationKind = 'SKIPPED' | 'OFF_LIST';

export interface DeviationProps {
  readonly id: string;
  readonly trancheNumber: number;
  readonly kind: DeviationKind;
  readonly ticker: string;
  readonly occurredAt: Date;
}

/** RF-CAR-07: desvio do plano; o livro desaconselha escolher a dedo (p. 109–110). */
export class Deviation extends Entity<string> {
  private constructor(private readonly props: DeviationProps) {
    super(props.id);
  }

  static restore(props: DeviationProps): Deviation {
    return new Deviation(props);
  }

  get trancheNumber(): number {
    return this.props.trancheNumber;
  }

  get kind(): DeviationKind {
    return this.props.kind;
  }

  get ticker(): string {
    return this.props.ticker;
  }

  get occurredAt(): Date {
    return new Date(this.props.occurredAt.getTime());
  }
}
