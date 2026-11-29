import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SchedulerRegistry } from '@nestjs/schedule';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { ImportRunStartedResponse, ProblemDetails } from '@mf/contracts';

import { ImportRun } from '../../src/modules/market-data/domain/model/import-run.aggregate.js';
import {
  IMPORT_RUN_REPOSITORY,
  SOURCE_BASE_URLS,
} from '../../src/modules/market-data/market-data.tokens.js';
import { HttpDownloader } from '../../src/shared/infrastructure/http/http-downloader.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { CLOCK, HTTP_DOWNLOADER } from '../../src/shared/shared.tokens.js';
import { localDate } from '../builders/dates.js';
import { FixedClock } from '../fakes/fixed-clock.js';
import {
  createTestApp,
  createTestDatabase,
  type ProviderOverride,
  type TestApp,
  type TestDatabase,
} from './support/create-test-app.js';
import {
  CADASTRE_PATH,
  fetchRun,
  heldRoute,
  officialSourceRoutes,
  useRoutes,
  waitForRunEnd,
} from './support/data-import-api.js';
import { FakeSourceServer, type SourceRoute } from './support/fake-source-server.js';

const UPDATES_URL = '/api/v1/data-imports/updates';

describe('data import update routes', () => {
  let server: FakeSourceServer;
  let downloads: string;
  let testApp: TestApp | undefined;

  const overrides = (): readonly ProviderOverride[] => [
    { provide: CLOCK, useValue: new FixedClock(localDate('2026-10-28')) },
    {
      provide: HTTP_DOWNLOADER,
      useValue: new HttpDownloader({
        version: '1.0.0',
        directory: downloads,
        sleep: () => Promise.resolve(),
      }),
    },
    {
      provide: SOURCE_BASE_URLS,
      useValue: { cvm: server.baseUrl, b3: server.baseUrl, bcb: server.baseUrl },
    },
  ];

  const startUpdate = (app: TestApp) => fetch(`${app.baseUrl}${UPDATES_URL}`, { method: 'POST' });

  const holdCadastre = (): (() => void) => {
    const cadastre = officialSourceRoutes().get(CADASTRE_PATH) as SourceRoute;
    const held = heldRoute(cadastre);
    useRoutes(server, officialSourceRoutes());
    server.routes.set(CADASTRE_PATH, held.route);
    return held.release;
  };

  beforeEach(async () => {
    downloads = await mkdtemp(join(tmpdir(), 'mf-updates-'));
    server = new FakeSourceServer();
    await server.start();
  });

  afterEach(async () => {
    await testApp?.close();
    testApp = undefined;
    await server.stop();
    await rm(downloads, { recursive: true, force: true });
  });

  describe('DL-01 POST updates', () => {
    it('responds 202 with the run id while the sources are still in progress', async () => {
      const release = holdCadastre();
      testApp = await createTestApp({ overrides: overrides() });

      const response = await startUpdate(testApp);
      const { runId } = (await response.json()) as ImportRunStartedResponse;
      const inProgress = await fetchRun(testApp.baseUrl, runId);
      release();
      const finished = await waitForRunEnd(testApp.baseUrl, runId);

      expect(response.status).toBe(202);
      expect(inProgress.status).toBe('RUNNING');
      expect(finished.finishedAt).not.toBeNull();
    });

    it('processes the cadastre, the FCA, the 6 ITR/DFP files, COTAHIST and CDI', async () => {
      useRoutes(server, officialSourceRoutes());
      testApp = await createTestApp({ overrides: overrides() });

      const response = await startUpdate(testApp);
      const { runId } = (await response.json()) as ImportRunStartedResponse;
      const finished = await waitForRunEnd(testApp.baseUrl, runId);
      const prisma = testApp.app.get(PrismaService);

      expect(finished.status).toBe('SUCCEEDED');
      expect(finished.sources.map(({ source }) => source)).toEqual([
        'cad_cia_aberta.csv',
        'fca_cia_aberta_2026.zip',
        'itr_cia_aberta_2026.zip',
        'dfp_cia_aberta_2026.zip',
        'itr_cia_aberta_2025.zip',
        'dfp_cia_aberta_2025.zip',
        'itr_cia_aberta_2024.zip',
        'dfp_cia_aberta_2024.zip',
        'COTAHIST',
        'CDI',
      ]);
      expect(await prisma.company.count()).toBeGreaterThan(0);
      expect(await prisma.tickerListing.count()).toBeGreaterThan(0);
      expect(await prisma.financialStatement.count()).toBeGreaterThan(0);
      expect(await prisma.dailyQuote.count()).toBeGreaterThan(0);
      expect(await prisma.benchmarkPoint.count()).toBeGreaterThan(0);
    });

    it('answers 404 with Problem Details for a run that does not exist', async () => {
      testApp = await createTestApp({ overrides: overrides() });

      const response = await fetch(`${testApp.baseUrl}/api/v1/data-imports/runs/nao-existe`);
      const problem = (await response.json()) as ProblemDetails;

      expect(response.status).toBe(404);
      expect(problem.code).toBe('MARKET_DATA_RUN_NOT_FOUND');
    });
  });

  describe('DL-02 concurrent update', () => {
    it('responds 409 with MARKET_DATA_UPDATE_CONFLICT while a run is in progress', async () => {
      const release = holdCadastre();
      testApp = await createTestApp({ overrides: overrides() });
      const first = await startUpdate(testApp);
      const { runId } = (await first.json()) as ImportRunStartedResponse;

      const second = await startUpdate(testApp);
      const problem = (await second.json()) as ProblemDetails;
      release();
      await waitForRunEnd(testApp.baseUrl, runId);

      expect(second.status).toBe(409);
      expect(second.headers.get('content-type')).toContain('application/problem+json');
      expect(problem.code).toBe('MARKET_DATA_UPDATE_CONFLICT');
    });

    it('accepts exactly one of many simultaneous requests and answers 409 to the rest', async () => {
      const release = holdCadastre();
      testApp = await createTestApp({ overrides: overrides() });
      const app = testApp;

      const responses = await Promise.all(Array.from({ length: 8 }, () => startUpdate(app)));
      const accepted = responses.filter((response) => response.status === 202);
      const refused = responses.filter((response) => response.status === 409);
      const [winner] = accepted;
      if (!winner) throw new Error('nenhuma execução aceita');
      const { runId } = (await winner.json()) as ImportRunStartedResponse;
      release();
      await waitForRunEnd(testApp.baseUrl, runId);

      expect(accepted).toHaveLength(1);
      expect(refused).toHaveLength(7);
    });

    it('accepts a new update after the previous run ends', async () => {
      useRoutes(server, officialSourceRoutes());
      testApp = await createTestApp({ overrides: overrides() });
      const first = await startUpdate(testApp);
      const firstRun = (await first.json()) as ImportRunStartedResponse;
      await waitForRunEnd(testApp.baseUrl, firstRun.runId);

      const second = await startUpdate(testApp);
      const secondRun = (await second.json()) as ImportRunStartedResponse;
      await waitForRunEnd(testApp.baseUrl, secondRun.runId);

      expect(second.status).toBe(202);
    });
  });

  describe('RF-ING-10 schedule wiring in the real module', () => {
    it('SCH-01 registers the 4 market-data jobs at boot when enabled', async () => {
      testApp = await createTestApp({
        overrides: overrides(),
        env: { MARKET_DATA_SCHEDULE_ENABLED: 'true' },
      });

      const names = [...testApp.app.get(SchedulerRegistry).getCronJobs().keys()].sort();

      expect(names).toEqual([
        'market-data.cdi',
        'market-data.cvm',
        'market-data.cvm-window',
        'market-data.quotes',
      ]);
    });

    it('SCH-03 registers no job when disabled', async () => {
      testApp = await createTestApp({ overrides: overrides() });

      expect(testApp.app.get(SchedulerRegistry).getCronJobs().size).toBe(0);
    });
  });

  describe('DL-11 restart during a run', () => {
    let database: TestDatabase;

    beforeEach(async () => {
      database = await createTestDatabase();
    });

    afterEach(async () => {
      await testApp?.close();
      testApp = undefined;
      await database.cleanup();
    });

    it('marks the interrupted run as failed at boot and allows a new one', async () => {
      useRoutes(server, officialSourceRoutes());
      const before = await createTestApp({ overrides: overrides(), database });
      await before.app.get<{ save(run: ImportRun): Promise<void> }>(IMPORT_RUN_REPOSITORY).save(
        ImportRun.start({
          id: 'interrompida',
          startedAt: new Date('2026-10-28T12:00:00.000Z'),
          sources: [{ id: 'interrompida-000', source: 'CDI' }],
        }),
      );
      await before.close();

      testApp = await createTestApp({ overrides: overrides(), database });
      const recovered = await fetchRun(testApp.baseUrl, 'interrompida');
      const next = await startUpdate(testApp);
      const { runId } = (await next.json()) as ImportRunStartedResponse;
      await waitForRunEnd(testApp.baseUrl, runId);

      expect(recovered.status).toBe('FAILED');
      expect(recovered.finishedAt).not.toBeNull();
      expect(recovered.sources[0]).toMatchObject({
        result: 'FAILED',
        message: expect.stringContaining('reiniciou') as string,
      });
      expect(next.status).toBe(202);
    });
  });
});
