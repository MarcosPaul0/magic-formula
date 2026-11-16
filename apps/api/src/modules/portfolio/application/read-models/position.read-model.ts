import type { Position } from '../../domain/model/position.entity.js';

/** BUY-09: decimais em `string`, sem arredondar; datas `AAAA-MM-DD`. */
export interface PositionReadModel {
  readonly id: string;
  readonly trancheNumber: number;
  readonly ticker: string;
  readonly purchaseDate: string;
  readonly quantity: number;
  readonly averagePrice: string;
  readonly costs: string;
  readonly plannedSaleDate: string;
  readonly isOffList: boolean;
}

export function toPositionReadModel(position: Position): PositionReadModel {
  return {
    id: position.id,
    trancheNumber: position.trancheNumber,
    ticker: position.ticker,
    purchaseDate: position.purchaseDate.toString(),
    quantity: position.quantity,
    averagePrice: position.averagePrice.toString(),
    costs: position.costs.toString(),
    plannedSaleDate: position.plannedSaleDate.toString(),
    isOffList: position.isOffList,
  };
}
