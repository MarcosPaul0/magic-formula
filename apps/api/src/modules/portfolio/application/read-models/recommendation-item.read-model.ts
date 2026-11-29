import type { RecommendationItemStatus } from '../../domain/value-objects/recommendation-item.vo.js';
import type { RecommendationItem } from '../../domain/value-objects/recommendation-item.vo.js';

/** REC-06: decimais em `string`, sem arredondar; datas `AAAA-MM-DD`. */
export interface RecommendationItemReadModel {
  readonly ticker: string;
  readonly name: string;
  readonly finalPosition: number;
  readonly referencePrice: string;
  readonly priceDate: string;
  readonly suggestedQuantity: number;
  readonly suggestedValue: string;
  readonly status: RecommendationItemStatus;
  /** DEV-03: ticker pulado que esta substituta repõe. */
  readonly substituteFor: string | undefined;
}

export function toRecommendationItemReadModel(
  item: RecommendationItem,
): RecommendationItemReadModel {
  return {
    ticker: item.ticker,
    name: item.name,
    finalPosition: item.finalPosition,
    referencePrice: item.referencePrice.toString(),
    priceDate: item.priceDate.toString(),
    suggestedQuantity: item.suggestedQuantity,
    suggestedValue: item.suggestedValue.toString(),
    status: item.status,
    substituteFor: item.substituteFor,
  };
}
