/** RF-EXP-02: CSV ou PDF da lista de compras do lote. */
export type TranchePurchasesFormat = 'csv' | 'pdf';

export interface ExportTranchePurchasesQuery {
  readonly trancheNumber: number;
  readonly format: TranchePurchasesFormat;
}
