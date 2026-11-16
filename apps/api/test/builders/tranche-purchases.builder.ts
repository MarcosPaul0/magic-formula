import type {
  TranchePurchaseItemReadModel,
  TranchePurchasesReadModel,
} from '../../src/modules/portfolio/application/read-models/tranche-purchases.read-model.js';

/** 72 WEGE3 a R$ 46,16 no pregão de 30/12/2026 (REC-07). */
export function aTranchePurchaseItem(
  overrides: Partial<TranchePurchaseItemReadModel> = {},
): TranchePurchaseItemReadModel {
  return {
    ticker: 'WEGE3',
    quantity: 72,
    referencePrice: '46.16',
    priceDate: '2026-12-30',
    value: '3323.52',
    ...overrides,
  };
}

/**
 * Lote 1 de R$ 20.000 em 04/01/2027, pregão de referência 30/12/2026: WEGE3 e RADL3 com preço
 * de muitas casas, para conferir o arredondamento só na exportação.
 */
export function aTranchePurchases(
  overrides: Partial<TranchePurchasesReadModel> = {},
): TranchePurchasesReadModel {
  return {
    trancheNumber: 1,
    trancheDate: '2027-01-04',
    referenceSessionDate: '2026-12-30',
    capital: '20000',
    total: '19986.88875',
    leftover: '13.11125',
    items: [
      aTranchePurchaseItem(),
      aTranchePurchaseItem({
        ticker: 'RADL3',
        quantity: 1250,
        referencePrice: '13.330695',
        priceDate: '2026-12-29',
        value: '16663.36875',
      }),
    ],
    ...overrides,
  };
}
