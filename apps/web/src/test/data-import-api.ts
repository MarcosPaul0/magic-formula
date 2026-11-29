import { http, HttpResponse } from 'msw';

import type {
  DataImportHistoryItem,
  DataImportHistoryResponse,
  DataStatusResponse,
  ImportRunResponse,
  ProblemDetails,
  UploadPreviewResponse,
} from '@mf/contracts';

const API = 'http://localhost:3000/api/v1/data-imports';

export const dataImportUrls = {
  status: `${API}/status`,
  history: API,
  updates: `${API}/updates`,
  run: (runId: string) => `${API}/runs/${runId}`,
  uploads: `${API}/uploads`,
  upload: (previewId: string) => `${API}/uploads/${previewId}`,
  confirmations: `${API}/uploads/confirmations`,
};

export function aDataStatus(overrides: Partial<DataStatusResponse> = {}): DataStatusResponse {
  return {
    isEmpty: false,
    lastSession: '2026-10-27',
    lastStatementReceivedAt: '2026-10-21',
    lastCadastreImportDate: '2026-10-30',
    isQuotesStale: false,
    isStatementsStale: false,
    ...overrides,
  };
}

export function anImportRun(overrides: Partial<ImportRunResponse> = {}): ImportRunResponse {
  return {
    id: 'run-1',
    status: 'RUNNING',
    startedAt: '2026-10-30T12:00:00.000Z',
    finishedAt: null,
    sources: [],
    ...overrides,
  };
}

export function aPreview(overrides: Partial<UploadPreviewResponse> = {}): UploadPreviewResponse {
  return {
    previewId: 'preview-1',
    fileName: 'itr_cia_aberta_2026.zip',
    detectedType: 'CVM_QUARTERLY',
    coveredPeriod: { start: '2026-03-31', end: '2026-09-30' },
    companyCount: 3,
    tickerCount: null,
    recordCount: 9,
    warningCount: 0,
    ...overrides,
  };
}

export function aHistoryItem(
  overrides: Partial<DataImportHistoryItem> = {},
): DataImportHistoryItem {
  return {
    id: 'import-1',
    source: 'B3_QUOTES',
    fileName: 'COTAHIST_D27102026.ZIP',
    sha256: '0123456789abcdef0123456789abcdef',
    importedAt: '2026-10-30T12:00:00.000Z',
    recordCount: 1234,
    parserVersion: 'cotahist@1',
    result: 'SUCCEEDED',
    errorMessage: null,
    ...overrides,
  };
}

export function aHistoryPage(
  overrides: Partial<DataImportHistoryResponse> = {},
): DataImportHistoryResponse {
  return { items: [], page: 1, pageSize: 20, totalItems: 0, totalPages: 0, ...overrides };
}

export function aProblem(status: number, code: string, detail: string): ProblemDetails {
  return { type: `/problems/${code}`, title: 'Erro', status, detail, code };
}

/** Respostas de uma `/dados` em repouso; cada teste troca só o que importa para ele. */
export const dataPageHandlers = (status: DataStatusResponse = aDataStatus()) => [
  http.get(dataImportUrls.status, () => HttpResponse.json(status)),
  http.get(dataImportUrls.history, () => HttpResponse.json(aHistoryPage())),
];
