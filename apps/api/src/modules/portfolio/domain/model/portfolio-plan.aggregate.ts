import { AggregateRoot, Decimal, err, type LocalDate, ok, type Result } from '@mf/shared-kernel';

import { AcknowledgementRequiredError } from '../errors/acknowledgement-required.error.js';
import { AlreadyHeldConflictError } from '../errors/already-held-conflict.error.js';
import type { InvalidPurchaseError } from '../errors/invalid-purchase.error.js';
import { PositionNotFoundError } from '../errors/position-not-found.error.js';
import { RecommendationLockedConflictError } from '../errors/recommendation-locked-conflict.error.js';
import { RecommendationNotFoundError } from '../errors/recommendation-not-found.error.js';
import { TickerNotInRankingError } from '../errors/ticker-not-in-ranking.error.js';
import { TrancheNotFoundError } from '../errors/tranche-not-found.error.js';
import { TrancheOutOfOrderConflictError } from '../errors/tranche-out-of-order-conflict.error.js';
import { DeviationRegistered } from '../events/deviation-registered.event.js';
import { PurchaseConfirmed } from '../events/purchase-confirmed.event.js';
import { EqualWeightQuantitySizer } from '../services/equal-weight-quantity.sizer.js';
import { TrancheScheduleFactory } from '../services/tranche-schedule.factory.js';
import { TrancheSelectionPolicy } from '../services/tranche-selection.policy.js';
import type { BusinessDayCalendar } from '../value-objects/business-day-calendar.vo.js';
import type { PlanSettings } from '../value-objects/plan-settings.vo.js';
import { Purchase, type PurchaseProps } from '../value-objects/purchase.vo.js';
import type {
  PricedRankingRow,
  RankingForSelection,
} from '../value-objects/ranking-for-selection.vo.js';
import {
  RecommendationItem,
  type RecommendationItemStatus,
} from '../value-objects/recommendation-item.vo.js';
import { TrancheRecommendation } from '../value-objects/tranche-recommendation.vo.js';
import { Deviation, type DeviationKind } from './deviation.entity.js';
import { Position } from './position.entity.js';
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
  readonly deviations: readonly Deviation[];
}

export interface RecommendTrancheInput {
  readonly trancheNumber: number;
  /** Ranking no último pregão ≤ min(hoje, data do lote) (REC-01). */
  readonly ranking: RankingForSelection;
  readonly calendar: BusinessDayCalendar;
  readonly now: Date;
}

export type RecommendTrancheError =
  | TrancheNotFoundError
  | TrancheOutOfOrderConflictError
  | RecommendationNotFoundError
  | RecommendationLockedConflictError;

export interface ConfirmPurchaseInput {
  readonly trancheNumber: number;
  readonly ticker: string;
  readonly positionId: string;
  readonly purchase: PurchaseProps;
  readonly calendar: BusinessDayCalendar;
  readonly today: LocalDate;
}

export interface ConfirmTrancheAsSuggestedInput {
  readonly trancheNumber: number;
  readonly newPositionId: () => string;
  readonly calendar: BusinessDayCalendar;
  readonly today: LocalDate;
}

export interface EditPurchaseInput {
  readonly positionId: string;
  readonly purchase: PurchaseProps;
  readonly calendar: BusinessDayCalendar;
  readonly today: LocalDate;
}

export type ConfirmPurchaseError =
  | TrancheNotFoundError
  | RecommendationNotFoundError
  | InvalidPurchaseError
  | AlreadyHeldConflictError;

export interface MarkNotBoughtInput {
  readonly trancheNumber: number;
  readonly ticker: string;
  readonly deviationId: string;
  /** Ranking do snapshot da recomendação do lote. */
  readonly ranking: RankingForSelection;
  readonly now: Date;
}

export interface UseSubstituteInput {
  readonly trancheNumber: number;
  readonly skippedTicker: string;
  /** Ranking do snapshot da recomendação do lote. */
  readonly ranking: RankingForSelection;
}

export interface AddOffListPurchaseInput extends ConfirmPurchaseInput {
  readonly deviationId: string;
  /** Ranking do snapshot da recomendação do lote. */
  readonly ranking: RankingForSelection;
  readonly now: Date;
}

export type AddOffListPurchaseError = ConfirmPurchaseError | TickerNotInRankingError;

interface RecommendedTranche {
  readonly tranche: Tranche;
  readonly recommendation: TrancheRecommendation;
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
        deviations: [],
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

  /**
   * RF-CAR-03: recomenda o próximo lote pendente (REC-11); num lote já recomendado,
   * gera de novo (REC-13).
   */
  recommendTranche(input: RecommendTrancheInput): Result<Tranche, RecommendTrancheError> {
    const tranche = this.tranche(input.trancheNumber);
    if (!tranche) return err(new TrancheNotFoundError(input.trancheNumber));
    if (tranche.recommendation) return this.regenerateTranche(input);
    const nextPending =
      this.props.tranches.find((candidate) => !candidate.recommendation) ?? tranche;
    if (nextPending.number !== tranche.number) {
      return err(new TrancheOutOfOrderConflictError(nextPending.number));
    }
    return ok(
      this.replaceTranche(tranche.withRecommendation(this.buildRecommendation(tranche, input))),
    );
  }

  /** REC-13: troca a recomendação enquanto nenhuma ação do lote foi comprada nem pulada. */
  regenerateTranche(input: RecommendTrancheInput): Result<Tranche, RecommendTrancheError> {
    const tranche = this.tranche(input.trancheNumber);
    if (!tranche) return err(new TrancheNotFoundError(input.trancheNumber));
    if (!tranche.recommendation) return err(RecommendationNotFoundError.forTranche(tranche.number));
    if (this.isTrancheLocked(tranche)) {
      return err(new RecommendationLockedConflictError(tranche.number));
    }
    return ok(
      this.replaceTranche(tranche.withRecommendation(this.buildRecommendation(tranche, input))),
    );
  }

  private isTrancheLocked(tranche: Tranche): boolean {
    return (
      (tranche.recommendation?.isLocked ?? false) ||
      this.props.positions.some((position) => position.trancheNumber === tranche.number)
    );
  }

  /** REC-02, REC-15: nunca `ebit_negativo` nem empresa já na carteira. */
  private buildRecommendation(
    tranche: Tranche,
    input: RecommendTrancheInput,
  ): TrancheRecommendation {
    const rows = TrancheSelectionPolicy.select({
      ranking: input.ranking,
      heldCnpjs: this.heldCnpjs(),
      excludedCnpjs: [],
      size: tranche.size,
    });
    return TrancheRecommendation.of({
      snapshotId: input.ranking.snapshotId,
      rankingAsOf: input.ranking.asOf,
      adjustedDate: input.calendar.nextBusinessDayOnOrAfter(tranche.baseDate),
      recommendedAt: input.now,
      items: rows.map((row) => this.recommendationItem(tranche, row, undefined)),
    });
  }

  /** REC-03, REC-04: quantidade com peso igual dentro do lote. */
  private recommendationItem(
    tranche: Tranche,
    row: PricedRankingRow,
    substituteFor: string | undefined,
  ): RecommendationItem {
    const { quantity } = EqualWeightQuantitySizer.size({
      capital: tranche.capital,
      count: tranche.size,
      price: row.quote.price,
      allowFractionalShares: this.props.settings.allowFractionalShares,
    });
    return RecommendationItem.of({
      ticker: row.ticker,
      cnpj: row.cnpj,
      name: row.name,
      finalPosition: row.finalPosition,
      referencePrice: row.quote.price,
      priceDate: row.quote.date,
      suggestedQuantity: quantity,
      status: 'OPEN',
      substituteFor,
    });
  }

  private heldCnpjs(): readonly string[] {
    return this.props.positions.map((position) => position.cnpj);
  }

  private replaceTranche(updated: Tranche): Tranche {
    this.props = {
      ...this.props,
      tranches: this.props.tranches.map((tranche) =>
        tranche.number === updated.number ? updated : tranche,
      ),
    };
    return updated;
  }

  /** BUY-01, BUY-02, BUY-08: confirma uma ação aberta da recomendação. */
  confirmPurchase(input: ConfirmPurchaseInput): Result<Position, ConfirmPurchaseError> {
    const found = this.recommendedTranche(input.trancheNumber);
    if (!found.ok) return found;
    const item = found.value.recommendation.findItem(input.ticker);
    if (item && this.isHeld(item.cnpj)) return err(new AlreadyHeldConflictError(item.ticker));
    if (!item?.isOpen) {
      return err(RecommendationNotFoundError.forItem(input.trancheNumber, input.ticker));
    }
    const purchase = Purchase.create(input.purchase, this.purchaseWindow(input.today));
    if (!purchase.ok) return purchase;
    return ok(
      this.openRecommendedPosition({
        trancheNumber: input.trancheNumber,
        item,
        positionId: input.positionId,
        purchase: purchase.value,
        calendar: input.calendar,
      }),
    );
  }

  /**
   * BUY-03: confirma as ações abertas com hoje, a quantidade sugerida, o preço de referência e
   * custos zero. Ação com quantidade sugerida 0 (REC-14) fica aberta.
   */
  confirmTrancheAsSuggested(
    input: ConfirmTrancheAsSuggestedInput,
  ): Result<readonly Position[], ConfirmPurchaseError> {
    const found = this.recommendedTranche(input.trancheNumber);
    if (!found.ok) return found;
    const confirmable = found.value.recommendation.items.filter(
      (item) => item.isOpen && item.suggestedQuantity > 0 && !this.isHeld(item.cnpj),
    );
    const purchases: { item: RecommendationItem; purchase: Purchase }[] = [];
    for (const item of confirmable) {
      const purchase = Purchase.create(
        {
          purchaseDate: input.today,
          quantity: item.suggestedQuantity,
          averagePrice: item.referencePrice,
          costs: Decimal.ZERO,
        },
        this.purchaseWindow(input.today),
      );
      if (!purchase.ok) return purchase;
      purchases.push({ item, purchase: purchase.value });
    }
    return ok(
      purchases.map(({ item, purchase }) =>
        this.openRecommendedPosition({
          trancheNumber: input.trancheNumber,
          item,
          positionId: input.newPositionId(),
          purchase,
          calendar: input.calendar,
        }),
      ),
    );
  }

  /** BUY-04: guarda os novos valores e recalcula a venda prevista. */
  editPurchase(
    input: EditPurchaseInput,
  ): Result<Position, PositionNotFoundError | InvalidPurchaseError> {
    const position = this.props.positions.find((candidate) => candidate.id === input.positionId);
    if (!position) return err(new PositionNotFoundError(input.positionId));
    const purchase = Purchase.create(input.purchase, this.purchaseWindow(input.today));
    if (!purchase.ok) return purchase;
    const edited = position.edited(purchase.value, input.calendar);
    this.props = {
      ...this.props,
      positions: this.props.positions.map((candidate) =>
        candidate.id === edited.id ? edited : candidate,
      ),
    };
    return ok(edited);
  }

  private recommendedTranche(
    trancheNumber: number,
  ): Result<RecommendedTranche, TrancheNotFoundError | RecommendationNotFoundError> {
    const tranche = this.tranche(trancheNumber);
    if (!tranche) return err(new TrancheNotFoundError(trancheNumber));
    const { recommendation } = tranche;
    if (!recommendation) return err(RecommendationNotFoundError.forTranche(trancheNumber));
    return ok({ tranche, recommendation });
  }

  private openRecommendedPosition(input: {
    readonly trancheNumber: number;
    readonly item: RecommendationItem;
    readonly positionId: string;
    readonly purchase: Purchase;
    readonly calendar: BusinessDayCalendar;
  }): Position {
    const position = Position.open(
      {
        id: input.positionId,
        trancheNumber: input.trancheNumber,
        ticker: input.item.ticker,
        cnpj: input.item.cnpj,
        purchase: input.purchase,
        isOffList: false,
      },
      input.calendar,
    );
    this.markItem(input.trancheNumber, input.item.ticker, 'CONFIRMED');
    this.addPosition(position);
    return position;
  }

  private markItem(trancheNumber: number, ticker: string, status: RecommendationItemStatus): void {
    const found = this.recommendedTranche(trancheNumber);
    if (!found.ok) throw found.error;
    const { tranche, recommendation } = found.value;
    this.replaceTranche(tranche.withRecommendation(recommendation.withItemStatus(ticker, status)));
  }

  /** BUY-10: o caso de uso publica o evento depois do commit. */
  private addPosition(position: Position): void {
    this.props = { ...this.props, positions: [...this.props.positions, position] };
    this.addEvent(
      new PurchaseConfirmed(
        this.id,
        position.id,
        position.ticker,
        position.purchaseDate.toString(),
        position.plannedSaleDate.toString(),
      ),
    );
  }

  private isHeld(cnpj: string): boolean {
    return this.props.positions.some((position) => position.cnpj === cnpj);
  }

  private purchaseWindow(today: LocalDate): { startDate: LocalDate; today: LocalDate } {
    return { startDate: this.props.settings.startDate, today };
  }

  get deviations(): readonly Deviation[] {
    return this.props.deviations;
  }

  /** DEV-06. */
  get deviationCount(): number {
    return this.props.deviations.length;
  }

  /**
   * DEV-01, DEV-02: marca "Não comprei", registra o desvio e devolve a substituta oferecida
   * (ou `undefined` quando o ranking não tem outra apta).
   */
  markNotBought(
    input: MarkNotBoughtInput,
  ): Result<RecommendationItem | undefined, TrancheNotFoundError | RecommendationNotFoundError> {
    const found = this.recommendedTranche(input.trancheNumber);
    if (!found.ok) return found;
    if (!found.value.recommendation.findItem(input.ticker)?.isOpen) {
      return err(RecommendationNotFoundError.forItem(input.trancheNumber, input.ticker));
    }
    this.markItem(input.trancheNumber, input.ticker, 'NOT_BOUGHT');
    this.registerDeviation({
      id: input.deviationId,
      trancheNumber: input.trancheNumber,
      kind: 'SKIPPED',
      ticker: input.ticker,
      occurredAt: input.now,
    });
    return this.substituteOffer(input.trancheNumber, input.ranking);
  }

  /** DEV-02: próxima do ranking pelas regras de REC-02, fora as já recomendadas no lote. */
  substituteOffer(
    trancheNumber: number,
    ranking: RankingForSelection,
  ): Result<RecommendationItem | undefined, TrancheNotFoundError | RecommendationNotFoundError> {
    const found = this.recommendedTranche(trancheNumber);
    if (!found.ok) return found;
    const { tranche, recommendation } = found.value;
    const [row] = TrancheSelectionPolicy.select({
      ranking,
      heldCnpjs: this.heldCnpjs(),
      excludedCnpjs: recommendation.items.map((item) => item.cnpj),
      size: 1,
    });
    return ok(row && this.recommendationItem(tranche, row, undefined));
  }

  /** DEV-03: acrescenta a substituta da ação pulada, aberta para confirmação. */
  useSubstitute(
    input: UseSubstituteInput,
  ): Result<RecommendationItem, TrancheNotFoundError | RecommendationNotFoundError> {
    const found = this.recommendedTranche(input.trancheNumber);
    if (!found.ok) return found;
    const { recommendation } = found.value;
    const isSkipped = recommendation.findItem(input.skippedTicker)?.status === 'NOT_BOUGHT';
    const isReplaced = recommendation.items.some(
      (item) => item.substituteFor === input.skippedTicker,
    );
    const offer = this.substituteOffer(input.trancheNumber, input.ranking);
    if (!offer.ok) return offer;
    if (!isSkipped || isReplaced || !offer.value) {
      return err(
        RecommendationNotFoundError.forSubstitute(input.trancheNumber, input.skippedTicker),
      );
    }
    const substitute = offer.value.withSubstituteFor(input.skippedTicker);
    this.replaceTranche(
      found.value.tranche.withRecommendation(recommendation.withAddedItem(substitute)),
    );
    return ok(substitute);
  }

  /**
   * DEV-04, DEV-05: compra de um ticker do snapshot do lote que não está na recomendação.
   * Um ticker recomendado é confirmado como compra normal, sem desvio.
   */
  addOffListPurchase(input: AddOffListPurchaseInput): Result<Position, AddOffListPurchaseError> {
    const found = this.recommendedTranche(input.trancheNumber);
    if (!found.ok) return found;
    if (found.value.recommendation.findItem(input.ticker)) return this.confirmPurchase(input);
    const row = input.ranking.findByTicker(input.ticker);
    if (!row) return err(new TickerNotInRankingError(input.ticker));
    if (this.isHeld(row.cnpj)) return err(new AlreadyHeldConflictError(row.ticker));
    const purchase = Purchase.create(input.purchase, this.purchaseWindow(input.today));
    if (!purchase.ok) return purchase;
    const position = Position.open(
      {
        id: input.positionId,
        trancheNumber: input.trancheNumber,
        ticker: row.ticker,
        cnpj: row.cnpj,
        purchase: purchase.value,
        isOffList: true,
      },
      input.calendar,
    );
    this.addPosition(position);
    this.registerDeviation({
      id: input.deviationId,
      trancheNumber: input.trancheNumber,
      kind: 'OFF_LIST',
      ticker: row.ticker,
      occurredAt: input.now,
    });
    return ok(position);
  }

  /** DEV-07: o caso de uso publica o evento depois do commit. */
  private registerDeviation(props: {
    readonly id: string;
    readonly trancheNumber: number;
    readonly kind: DeviationKind;
    readonly ticker: string;
    readonly occurredAt: Date;
  }): void {
    const deviation = Deviation.restore(props);
    this.props = { ...this.props, deviations: [...this.props.deviations, deviation] };
    this.addEvent(
      new DeviationRegistered(this.id, deviation.id, props.kind, props.ticker, props.trancheNumber),
    );
  }
}
