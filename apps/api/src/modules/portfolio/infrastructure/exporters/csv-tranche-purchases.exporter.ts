import { LEGAL_DISCLAIMER } from '@mf/contracts';
import { Decimal } from '@mf/shared-kernel';

import {
  CSV_CONTENT_TYPE,
  csvDate,
  csvDecimal,
  encodeCsv,
} from '../../../../shared/infrastructure/files/csv-writer.js';
import type {
  ExportedFile,
  TranchePurchasesExporter,
} from '../../application/ports/tranche-purchases-exporter.port.js';
import type {
  TranchePurchaseItemReadModel,
  TranchePurchasesReadModel,
} from '../../application/read-models/tranche-purchases.read-model.js';

const MONEY_PLACES = 2;

const HEADER = [
  'Ticker',
  'Quantidade',
  'Preço de referência (R$)',
  'Data do pregão',
  'Valor (R$)',
] as const;

function storedDecimal(value: string): Decimal {
  const decimal = Decimal.fromString(value);
  if (!decimal.ok) throw decimal.error;
  return decimal.value;
}

function itemFields(item: TranchePurchaseItemReadModel): readonly string[] {
  return [
    item.ticker,
    String(item.quantity),
    csvDecimal(storedDecimal(item.referencePrice), MONEY_PLACES),
    csvDate(item.priceDate),
    csvDecimal(storedDecimal(item.value), MONEY_PLACES),
  ];
}

/** RF-EXP-02: a lista de compras no formato do ranking (EXP-02), com o aviso legal na 1ª linha. */
export class CsvTranchePurchasesExporter implements TranchePurchasesExporter {
  export(purchases: TranchePurchasesReadModel): Promise<ExportedFile> {
    return Promise.resolve({
      contentType: CSV_CONTENT_TYPE,
      fileName: `lote-${String(purchases.trancheNumber)}-${purchases.referenceSessionDate}.csv`,
      content: encodeCsv([[LEGAL_DISCLAIMER], [...HEADER], ...purchases.items.map(itemFields)]),
    });
  }
}
