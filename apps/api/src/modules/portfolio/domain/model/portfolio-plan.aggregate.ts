import {
  AggregateRoot,
  type Decimal,
  err,
  type LocalDate,
  ok,
  type Result,
} from '@mf/shared-kernel';

import { AcknowledgementRequiredError } from '../errors/acknowledgement-required.error.js';
import { TrancheScheduleFactory } from '../services/tranche-schedule.factory.js';
import type { BusinessDayCalendar } from '../value-objects/business-day-calendar.vo.js';
import type { PlanSettings } from '../value-objects/plan-settings.vo.js';
import type { TrancheRecommendation } from '../value-objects/tranche-recommendation.vo.js';
import type { Position } from './position.entity.js';
import { Tranche, type TrancheStatus } from './tranche.entity.js';

export interface CreatePortfolioPlanInput {
  readonly id: string;
  readonly settings: PlanSettings;
  /** PLN-08, PLN-09: "Li e entendi os pontos acima" marcado. */
  readonly isAcknowledged: boolean;
  /** PLN-10: data e hora do aceite, que é também a criação. */
  readonly now: Date;
}

export interface PortfolioPlanProps {
  readonly id: string;
  readonly settings: PlanSettings;
  readonly acknowledgedAt: Date;
  readonly createdAt: Date;
  readonly tranches: readonly Tranche[];
  readonly positions: readonly Position[];
}

/** SCH-10: lote como a tela mostra, com a data já ajustada para dia útil. */
export interface ScheduledTranche {
  readonly number: number;
  readonly size: number;
  readonly capital: Decimal;
  readonly scheduledDate: LocalDate;
  readonly status: TrancheStatus;
  readonly recommendation: TrancheRecommendation | undefined;
}

/** RF-CAR-01 a 04, RF-CAR-07: plano de carteira, entrada única das regras dos Passos 4 e 5. */
export class PortfolioPlan extends AggregateRoot<string> {
  private props: PortfolioPlanProps;

  private constructor(props: PortfolioPlanProps) {
    super(props.id);
    this.props = props;
  }

  static create(
    input: CreatePortfolioPlanInput,
  ): Result<PortfolioPlan, AcknowledgementRequiredError> {
    if (!input.isAcknowledged) return err(new AcknowledgementRequiredError());
    const tranches = TrancheScheduleFactory.build(input.settings).map((template) =>
      Tranche.restore({ ...template, recommendation: undefined }),
    );
    return ok(
      new PortfolioPlan({
        id: input.id,
        settings: input.settings,
        acknowledgedAt: input.now,
        createdAt: input.now,
        tranches,
        positions: [],
      }),
    );
  }

  static restore(props: PortfolioPlanProps): PortfolioPlan {
    return new PortfolioPlan(props);
  }

  get settings(): PlanSettings {
    return this.props.settings;
  }

  get acknowledgedAt(): Date {
    return new Date(this.props.acknowledgedAt.getTime());
  }

  get createdAt(): Date {
    return new Date(this.props.createdAt.getTime());
  }

  get tranches(): readonly Tranche[] {
    return this.props.tranches;
  }

  tranche(trancheNumber: number): Tranche | undefined {
    return this.props.tranches.find((tranche) => tranche.number === trancheNumber);
  }

  /** SCH-03, HOL-06: datas pendentes ajustadas com o calendário de agora. */
  scheduledTranches(calendar: BusinessDayCalendar): readonly ScheduledTranche[] {
    return this.props.tranches.map((tranche) => ({
      number: tranche.number,
      size: tranche.size,
      capital: tranche.capital,
      scheduledDate: tranche.scheduledDate(calendar),
      status: tranche.status,
      recommendation: tranche.recommendation,
    }));
  }

  /** BUY-06: só compras confirmadas são posições. */
  get activePositions(): readonly Position[] {
    return this.props.positions;
  }

  /** PLN-12, PLN-13: só sem compra confirmada. */
  get canBeDeleted(): boolean {
    return this.props.positions.length === 0;
  }
}
