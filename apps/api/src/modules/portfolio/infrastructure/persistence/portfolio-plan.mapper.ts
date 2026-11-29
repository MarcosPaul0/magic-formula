import { Decimal, LocalDate } from '@mf/shared-kernel';

import { Deviation, type DeviationKind } from '../../domain/model/deviation.entity.js';
import { PortfolioPlan } from '../../domain/model/portfolio-plan.aggregate.js';
import { Position } from '../../domain/model/position.entity.js';
import { Tranche } from '../../domain/model/tranche.entity.js';
import { PlanSettings } from '../../domain/value-objects/plan-settings.vo.js';
import {
  RecommendationItem,
  type RecommendationItemStatus,
} from '../../domain/value-objects/recommendation-item.vo.js';
import { TAX_REGIMES, type TaxRegime } from '../../domain/value-objects/tax-regime.vo.js';
import { TrancheRecommendation } from '../../domain/value-objects/tranche-recommendation.vo.js';

export interface PortfolioPlanRecord {
  readonly id: string;
  readonly totalCapital: string;
  readonly targetPortfolioSize: number;
  readonly trancheIntervalMonths: number;
  readonly startDate: string;
  readonly taxRegime: string;
  readonly additionalContributionPerReplacement: string;
  readonly keepIfStillTopRanked: boolean;
  readonly allowFractionalShares: boolean;
  readonly acknowledgedAt: Date;
  readonly createdAt: Date;
}

export interface PortfolioTrancheRecord {
  readonly planId: string;
  readonly number: number;
  readonly baseDate: string;
  readonly size: number;
  readonly capital: string;
  readonly adjustedDate: string | null;
  readonly snapshotId: string | null;
  readonly rankingAsOf: string | null;
  readonly recommendedAt: Date | null;
}

export interface PortfolioRecommendationItemRecord {
  readonly planId: string;
  readonly trancheNumber: number;
  readonly ticker: string;
  readonly cnpj: string;
  readonly name: string;
  readonly finalPosition: number;
  readonly referencePrice: string;
  readonly priceDate: string;
  readonly suggestedQuantity: number;
  readonly status: string;
  readonly substituteFor: string | null;
  readonly sortOrder: number;
}

export interface PortfolioPositionRecord {
  readonly id: string;
  readonly planId: string;
  readonly trancheNumber: number;
  readonly ticker: string;
  readonly cnpj: string;
  readonly purchaseDate: string;
  readonly quantity: number;
  readonly averagePrice: string;
  readonly costs: string;
  readonly plannedSaleDate: string;
  readonly isOffList: boolean;
}

export interface PortfolioDeviationRecord {
  readonly id: string;
  readonly planId: string;
  readonly trancheNumber: number;
  readonly kind: string;
  readonly ticker: string;
  readonly occurredAt: Date;
}

/** O plano e todas as linhas que pendem dele. */
export interface PortfolioPlanRecords {
  readonly plan: PortfolioPlanRecord;
  readonly tranches: readonly PortfolioTrancheRecord[];
  readonly items: readonly PortfolioRecommendationItemRecord[];
  readonly positions: readonly PortfolioPositionRecord[];
  readonly deviations: readonly PortfolioDeviationRecord[];
}

const ITEM_STATUSES: readonly RecommendationItemStatus[] = ['OPEN', 'CONFIRMED', 'NOT_BOUGHT'];
const DEVIATION_KINDS: readonly DeviationKind[] = ['SKIPPED', 'OFF_LIST'];

/** O banco é só nosso: valor inválido é dado corrompido, e não erro esperado. */
function storedDecimal(value: string): Decimal {
  const decimal = Decimal.fromString(value);
  if (!decimal.ok) throw decimal.error;
  return decimal.value;
}

function storedDate(value: string): LocalDate {
  const date = LocalDate.parse(value);
  if (!date.ok) throw date.error;
  return date.value;
}

function storedChoice<T extends string>(value: string, allowed: readonly T[], field: string): T {
  const found = allowed.find((candidate) => candidate === value);
  if (found === undefined) throw new RangeError(`${field} inválido na base: ${value}`);
  return found;
}

function settingsOf(row: PortfolioPlanRecord): PlanSettings {
  return PlanSettings.restore({
    totalCapital: storedDecimal(row.totalCapital),
    targetPortfolioSize: row.targetPortfolioSize,
    trancheIntervalMonths: row.trancheIntervalMonths,
    startDate: storedDate(row.startDate),
    taxRegime: storedChoice<TaxRegime>(row.taxRegime, TAX_REGIMES, 'Regime fiscal'),
    additionalContributionPerReplacement: storedDecimal(row.additionalContributionPerReplacement),
    keepIfStillTopRanked: row.keepIfStillTopRanked,
    allowFractionalShares: row.allowFractionalShares,
  });
}

function itemOf(row: PortfolioRecommendationItemRecord): RecommendationItem {
  return RecommendationItem.of({
    ticker: row.ticker,
    cnpj: row.cnpj,
    name: row.name,
    finalPosition: row.finalPosition,
    referencePrice: storedDecimal(row.referencePrice),
    priceDate: storedDate(row.priceDate),
    suggestedQuantity: row.suggestedQuantity,
    status: storedChoice(row.status, ITEM_STATUSES, 'Situação do item'),
    substituteFor: row.substituteFor ?? undefined,
  });
}

function recommendationOf(
  row: PortfolioTrancheRecord,
  items: readonly PortfolioRecommendationItemRecord[],
): TrancheRecommendation | undefined {
  if (row.snapshotId === null) return undefined;
  if (row.rankingAsOf === null || row.adjustedDate === null || row.recommendedAt === null) {
    throw new RangeError(`Recomendação incompleta na base: lote ${String(row.number)}`);
  }
  return TrancheRecommendation.of({
    snapshotId: row.snapshotId,
    rankingAsOf: storedDate(row.rankingAsOf),
    adjustedDate: storedDate(row.adjustedDate),
    recommendedAt: row.recommendedAt,
    items: items
      .filter((item) => item.trancheNumber === row.number)
      .toSorted((left, right) => left.sortOrder - right.sortOrder)
      .map(itemOf),
  });
}

function trancheOf(
  row: PortfolioTrancheRecord,
  items: readonly PortfolioRecommendationItemRecord[],
): Tranche {
  return Tranche.restore({
    number: row.number,
    size: row.size,
    capital: storedDecimal(row.capital),
    baseDate: storedDate(row.baseDate),
    recommendation: recommendationOf(row, items),
  });
}

function positionOf(row: PortfolioPositionRecord): Position {
  return Position.restore({
    id: row.id,
    trancheNumber: row.trancheNumber,
    ticker: row.ticker,
    cnpj: row.cnpj,
    purchaseDate: storedDate(row.purchaseDate),
    quantity: row.quantity,
    averagePrice: storedDecimal(row.averagePrice),
    costs: storedDecimal(row.costs),
    plannedSaleDate: storedDate(row.plannedSaleDate),
    isOffList: row.isOffList,
  });
}

function deviationOf(row: PortfolioDeviationRecord): Deviation {
  return Deviation.restore({
    id: row.id,
    trancheNumber: row.trancheNumber,
    kind: storedChoice(row.kind, DEVIATION_KINDS, 'Tipo de desvio'),
    ticker: row.ticker,
    occurredAt: row.occurredAt,
  });
}

function planRecordOf(plan: PortfolioPlan): PortfolioPlanRecord {
  const { settings } = plan;
  return {
    id: plan.id,
    totalCapital: settings.totalCapital.toString(),
    targetPortfolioSize: settings.targetPortfolioSize,
    trancheIntervalMonths: settings.trancheIntervalMonths,
    startDate: settings.startDate.toString(),
    taxRegime: settings.taxRegime,
    additionalContributionPerReplacement: settings.additionalContributionPerReplacement.toString(),
    keepIfStillTopRanked: settings.keepIfStillTopRanked,
    allowFractionalShares: settings.allowFractionalShares,
    acknowledgedAt: plan.acknowledgedAt,
    createdAt: plan.createdAt,
  };
}

function trancheRecordOf(planId: string, tranche: Tranche): PortfolioTrancheRecord {
  const recommendation = tranche.recommendation;
  return {
    planId,
    number: tranche.number,
    baseDate: tranche.baseDate.toString(),
    size: tranche.size,
    capital: tranche.capital.toString(),
    adjustedDate: recommendation?.adjustedDate.toString() ?? null,
    snapshotId: recommendation?.snapshotId ?? null,
    rankingAsOf: recommendation?.rankingAsOf.toString() ?? null,
    recommendedAt: recommendation?.recommendedAt ?? null,
  };
}

function itemRecordsOf(planId: string, tranche: Tranche): PortfolioRecommendationItemRecord[] {
  return (tranche.recommendation?.items ?? []).map((item, sortOrder) => ({
    planId,
    trancheNumber: tranche.number,
    ticker: item.ticker,
    cnpj: item.cnpj,
    name: item.name,
    finalPosition: item.finalPosition,
    referencePrice: item.referencePrice.toString(),
    priceDate: item.priceDate.toString(),
    suggestedQuantity: item.suggestedQuantity,
    status: item.status,
    substituteFor: item.substituteFor ?? null,
    sortOrder,
  }));
}

function positionRecordOf(planId: string, position: Position): PortfolioPositionRecord {
  return {
    id: position.id,
    planId,
    trancheNumber: position.trancheNumber,
    ticker: position.ticker,
    cnpj: position.cnpj,
    purchaseDate: position.purchaseDate.toString(),
    quantity: position.quantity,
    averagePrice: position.averagePrice.toString(),
    costs: position.costs.toString(),
    plannedSaleDate: position.plannedSaleDate.toString(),
    isOffList: position.isOffList,
  };
}

function deviationRecordOf(planId: string, deviation: Deviation): PortfolioDeviationRecord {
  return {
    id: deviation.id,
    planId,
    trancheNumber: deviation.trancheNumber,
    kind: deviation.kind,
    ticker: deviation.ticker,
    occurredAt: deviation.occurredAt,
  };
}

/** Prisma ⇄ domínio; decimais em TEXT sem arredondar e datas `AAAA-MM-DD`. */
export const PortfolioPlanMapper = {
  toDomain(records: PortfolioPlanRecords): PortfolioPlan {
    return PortfolioPlan.restore({
      id: records.plan.id,
      settings: settingsOf(records.plan),
      acknowledgedAt: records.plan.acknowledgedAt,
      createdAt: records.plan.createdAt,
      tranches: records.tranches
        .toSorted((left, right) => left.number - right.number)
        .map((row) => trancheOf(row, records.items)),
      positions: records.positions.map(positionOf),
      deviations: records.deviations.map(deviationOf),
    });
  },

  toPersistence(plan: PortfolioPlan): PortfolioPlanRecords {
    return {
      plan: planRecordOf(plan),
      tranches: plan.tranches.map((tranche) => trancheRecordOf(plan.id, tranche)),
      items: plan.tranches.flatMap((tranche) => itemRecordsOf(plan.id, tranche)),
      positions: plan.activePositions.map((position) => positionRecordOf(plan.id, position)),
      deviations: plan.deviations.map((deviation) => deviationRecordOf(plan.id, deviation)),
    };
  },
};
