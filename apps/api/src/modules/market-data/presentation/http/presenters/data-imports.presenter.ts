import type { DataImportHistoryResponse, DataStatusResponse } from '@mf/contracts';

import type { DataImportHistoryPage } from '../../../application/read-models/data-import-history.read-model.js';
import type { DataStatusReadModel } from '../../../application/read-models/data-status.read-model.js';

export function toDataStatusResponse(status: DataStatusReadModel): DataStatusResponse {
  return {
    ...status,
    lastSession: status.lastSession ?? null,
    lastStatementReceivedAt: status.lastStatementReceivedAt ?? null,
    lastCadastreImportDate: status.lastCadastreImportDate ?? null,
  };
}

export function toDataImportHistoryResponse(
  history: DataImportHistoryPage,
): DataImportHistoryResponse {
  return {
    ...history,
    items: history.items.map((item) => ({
      ...item,
      importedAt: item.importedAt.toISOString(),
      errorMessage: item.errorMessage ?? null,
    })),
  };
}
