import type {
  ExportedFile,
  TranchePurchasesExporter,
} from '../../src/modules/portfolio/application/ports/tranche-purchases-exporter.port.js';
import type { TranchePurchasesReadModel } from '../../src/modules/portfolio/application/read-models/tranche-purchases.read-model.js';

/** Guarda o que recebeu e devolve os tickers, um por linha, como conteúdo. */
export class RecordingTranchePurchasesExporter implements TranchePurchasesExporter {
  readonly exported: TranchePurchasesReadModel[] = [];

  constructor(private readonly extension: string) {}

  export(purchases: TranchePurchasesReadModel): Promise<ExportedFile> {
    this.exported.push(purchases);
    return Promise.resolve({
      contentType: `test/${this.extension}`,
      fileName: `lote-${String(purchases.trancheNumber)}.${this.extension}`,
      content: new TextEncoder().encode(purchases.items.map(({ ticker }) => ticker).join('\n')),
    });
  }
}
