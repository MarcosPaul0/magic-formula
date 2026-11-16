import type { TranchePurchasesReadModel } from '../read-models/tranche-purchases.read-model.js';

/** Arquivo pronto para download; `fileName` é `lote-<n>-<AAAA-MM-DD>.<formato>`. */
export interface ExportedFile {
  readonly content: Uint8Array;
  readonly contentType: string;
  readonly fileName: string;
}

/** RF-EXP-02: grava a lista de compras do lote num formato; um exportador por formato. */
export interface TranchePurchasesExporter {
  export(purchases: TranchePurchasesReadModel): Promise<ExportedFile>;
}
