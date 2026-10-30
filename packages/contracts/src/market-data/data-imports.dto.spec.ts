import { describe, expect, it } from 'vitest';

import {
  ConfirmUploadsRequestSchema,
  DataImportHistoryQuerySchema,
  DataImportHistoryResponseSchema,
  DataStatusResponseSchema,
  ImportRunResponseSchema,
  ImportRunStartedResponseSchema,
  UploadPreviewResponseSchema,
} from './data-imports.dto.js';

const aPreview = {
  previewId: 'p1',
  fileName: 'itr_cia_aberta_2026.zip',
  detectedType: 'CVM_QUARTERLY',
  coveredPeriod: { start: '2026-03-31', end: '2026-06-30' },
  companyCount: 2,
  tickerCount: null,
  recordCount: 4,
  warningCount: 0,
};

const aRun = {
  id: 'r1',
  status: 'RUNNING',
  startedAt: '2026-10-30T12:00:00.000Z',
  finishedAt: null,
  sources: [{ id: 's1', source: 'CDI', result: 'PENDING', message: null }],
};

const aStatus = {
  isEmpty: false,
  lastSession: '2026-10-27',
  lastStatementReceivedAt: '2026-08-14',
  lastCadastreImportDate: '2026-10-30',
  isQuotesStale: false,
  isStatementsStale: true,
};

const aHistoryPage = {
  items: [
    {
      id: 'i1',
      source: 'B3_QUOTES',
      fileName: 'COTAHIST_D27102026.ZIP',
      sha256: 'abc',
      importedAt: '2026-10-30T12:00:00.000Z',
      recordCount: 10,
      parserVersion: '1',
      result: 'SUCCEEDED',
      errorMessage: null,
    },
  ],
  page: 1,
  pageSize: 20,
  totalItems: 1,
  totalPages: 1,
};

describe('DL-01 ImportRunStartedResponseSchema', () => {
  it('accepts a run id and rejects an empty one', () => {
    expect(ImportRunStartedResponseSchema.safeParse({ runId: 'r1' }).success).toBe(true);
    expect(ImportRunStartedResponseSchema.safeParse({ runId: '' }).success).toBe(false);
  });
});

describe('REG-08 ImportRunResponseSchema', () => {
  it('accepts a run in progress', () => {
    expect(ImportRunResponseSchema.safeParse(aRun).success).toBe(true);
  });

  it('rejects an unknown source result', () => {
    const body = { ...aRun, sources: [{ ...aRun.sources[0], result: 'DONE' }] };

    expect(ImportRunResponseSchema.safeParse(body).success).toBe(false);
  });
});

describe('UPL-03 UploadPreviewResponseSchema', () => {
  it('accepts type, period, counts and warnings', () => {
    expect(UploadPreviewResponseSchema.safeParse(aPreview).success).toBe(true);
  });

  it('rejects an unknown detected type', () => {
    const body = { ...aPreview, detectedType: 'CSV' };

    expect(UploadPreviewResponseSchema.safeParse(body).success).toBe(false);
  });

  it('rejects a period outside YYYY-MM-DD', () => {
    const body = { ...aPreview, coveredPeriod: { start: '31/03/2026', end: '2026-06-30' } };

    expect(UploadPreviewResponseSchema.safeParse(body).success).toBe(false);
  });
});

describe('UPL-04 ConfirmUploadsRequestSchema', () => {
  it('accepts preview ids and rejects an empty list', () => {
    expect(ConfirmUploadsRequestSchema.safeParse({ previewIds: ['p1'] }).success).toBe(true);
    expect(ConfirmUploadsRequestSchema.safeParse({ previewIds: [] }).success).toBe(false);
  });
});

describe('REG-02 DataStatusResponseSchema', () => {
  it('accepts dates and alert booleans, with null for what does not exist yet', () => {
    expect(DataStatusResponseSchema.safeParse(aStatus).success).toBe(true);
    expect(DataStatusResponseSchema.safeParse({ ...aStatus, lastSession: null }).success).toBe(
      true,
    );
  });

  it('rejects a body without an alert boolean', () => {
    const body = { ...aStatus, isQuotesStale: undefined };

    expect(DataStatusResponseSchema.safeParse(body).success).toBe(false);
  });
});

describe('REG-10 history contracts', () => {
  it('accepts a page of imports', () => {
    expect(DataImportHistoryResponseSchema.safeParse(aHistoryPage).success).toBe(true);
  });

  it('defaults the query to page 1 and coerces the query string', () => {
    expect(DataImportHistoryQuerySchema.parse({})).toEqual({ page: 1 });
    expect(DataImportHistoryQuerySchema.parse({ page: '3' })).toEqual({ page: 3 });
  });

  it('rejects page 0', () => {
    expect(DataImportHistoryQuerySchema.safeParse({ page: '0' }).success).toBe(false);
  });
});
