/** RF-EXP-02: uma linha da lista de compras; decimais em `string`, sem arredondar. */
export interface TranchePurchaseItemReadModel {
  readonly ticker: string;
  readonly quantity: number;
  readonly referencePrice: string;
  /** Pregão do preço de referência, `AAAA-MM-DD` (REC-06). */
  readonly priceDate: string;
  /** Quantidade × preço de referência. */
  readonly value: string;
}

/** RF-EXP-02: a lista de compras de um lote recomendado, como sai no CSV e no PDF. */
export interface TranchePurchasesReadModel {
  readonly trancheNumber: number;
  /** Data do lote, ajustada para dia útil, `AAAA-MM-DD`. */
  readonly trancheDate: string;
  /** Pregão de referência do snapshot da recomendação, `AAAA-MM-DD`; dá o nome do arquivo. */
  readonly referenceSessionDate: string;
  readonly capital: string;
  readonly total: string;
  /** REC-05: capital do lote − total. */
  readonly leftover: string;
  readonly items: readonly TranchePurchaseItemReadModel[];
}
