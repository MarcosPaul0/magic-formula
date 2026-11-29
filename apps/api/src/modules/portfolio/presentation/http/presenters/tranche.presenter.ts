import type { RecommendationItemDto, TrancheDto } from '@mf/contracts';

import type { RecommendationItemReadModel } from '../../../application/read-models/recommendation-item.read-model.js';
import type { TrancheReadModel } from '../../../application/read-models/tranche.read-model.js';
import { toPositionDto } from './portfolio-plan.presenter.js';

/** REC-06: o que falta vira `null` no JSON. */
export function toRecommendationItemDto(item: RecommendationItemReadModel): RecommendationItemDto {
  return { ...item, substituteFor: item.substituteFor ?? null };
}

/** RF-CAR-03: read model do lote → `TrancheDto`. */
export function toTrancheDto(tranche: TrancheReadModel): TrancheDto {
  const { recommendation, substituteOffer } = tranche;
  return {
    number: tranche.number,
    size: tranche.size,
    capital: tranche.capital,
    scheduledDate: tranche.scheduledDate,
    status: tranche.status,
    isBeforeScheduledDate: tranche.isBeforeScheduledDate,
    recommendation: recommendation
      ? { ...recommendation, items: recommendation.items.map(toRecommendationItemDto) }
      : null,
    substituteOffer: substituteOffer ? toRecommendationItemDto(substituteOffer) : null,
    positions: tranche.positions.map(toPositionDto),
  };
}
