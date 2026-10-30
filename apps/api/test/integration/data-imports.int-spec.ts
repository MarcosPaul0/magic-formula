import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  type DataImportHistoryResponse,
  DataImportHistoryResponseSchema,
  type DataStatusResponse,
  DataStatusResponseSchema,
  type ProblemDetails,
} from '@mf/contracts';

import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { CLOCK } from '../../src/shared/shared.tokens.js';
import { localDate } from '../builders/dates.js';
import { FixedClock } from '../fakes/fixed-clock.js';
import { createTestApp, type TestApp } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

const BASE = '/api/v1/data-imports';

describe('data import status and history routes', () => {
  let testApp: TestApp;
  let prisma: PrismaService;

  const getStatus = async (): Promise<DataStatusResponse> => {
    const response = await fetch(`${testApp.baseUrl}${BASE}/status`);
    return DataStatusResponseSchema.parse(await response.json());
  };

  const getHistory = async (query = ''): Promise<DataImportHistoryResponse> => {
    const response = await fetch(`${testApp.baseUrl}${BASE}${query}`);
    return DataImportHistoryResponseSchema.parse(await response.json());
  };

  const seedImports = async (count: number): Promise<void> => {
    for (let index = 0; index < count; index += 1) {
      await prisma.dataImport.create({
        data: {
          id: `import-${String(index)}`,
          source: 'B3_QUOTES',
          fileName: `COTAHIST_${String(index)}.ZIP`,
          sha256: `hash-${String(index)}`,
          importedAt: new Date(Date.UTC(2026, 9, 1, 12, index)),
          recordCount: index,
          parserVersion: '1',
          result: 'SUCCEEDED',
        },
      });
    }
  };

  beforeAll(async () => {
    testApp = await createTestApp({
      overrides: [{ provide: CLOCK, useValue: new FixedClock(localDate('2026-10-28')) }],
    });
    prisma = testApp.app.get(PrismaService);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await testApp.close();
  });

  describe('REG-05 GET status on an empty database', () => {
    it('reports empty, with no dates and no alerts', async () => {
      expect(await getStatus()).toEqual({
        isEmpty: true,
        lastSession: null,
        lastStatementReceivedAt: null,
        lastCadastreImportDate: null,
        isQuotesStale: false,
        isStatementsStale: false,
      });
    });
  });

  describe('REG-03 GET status with old quotes', () => {
    it('reports the last session and the quotes alert', async () => {
      await prisma.dailyQuote.create({
        data: {
          ticker: 'WEGE3',
          sessionDate: '2026-10-01',
          close: '45',
          volume: '1',
          tradeCount: 1,
          quantity: '1',
          specification: 'ON NM',
          isin: 'BRWEGEACNOR0',
        },
      });

      const status = await getStatus();

      expect(status.isEmpty).toBe(false);
      expect(status.lastSession).toBe('2026-10-01');
      expect(status.isQuotesStale).toBe(true);
    });
  });

  describe('REG-10 GET history', () => {
    it('lists newest first in pages of 20', async () => {
      await seedImports(25);

      const first = await getHistory();
      const second = await getHistory('?page=2');

      expect(first.items).toHaveLength(20);
      expect(first.items[0]?.id).toBe('import-24');
      expect(first).toMatchObject({ page: 1, pageSize: 20, totalItems: 25, totalPages: 2 });
      expect(second.items.map(({ id }) => id)).toEqual([
        'import-4',
        'import-3',
        'import-2',
        'import-1',
        'import-0',
      ]);
    });

    it('sends the fields of REG-01 in each item', async () => {
      await seedImports(1);

      const { items } = await getHistory();

      expect(items[0]).toEqual({
        id: 'import-0',
        source: 'B3_QUOTES',
        fileName: 'COTAHIST_0.ZIP',
        sha256: 'hash-0',
        importedAt: '2026-10-01T12:00:00.000Z',
        recordCount: 0,
        parserVersion: '1',
        result: 'SUCCEEDED',
        errorMessage: null,
      });
    });

    it('responds 400 for page 0', async () => {
      const response = await fetch(`${testApp.baseUrl}${BASE}?page=0`);
      const problem = (await response.json()) as ProblemDetails;

      expect(response.status).toBe(400);
      expect(problem.code).toBe('VALIDATION_ERROR');
    });
  });
});
