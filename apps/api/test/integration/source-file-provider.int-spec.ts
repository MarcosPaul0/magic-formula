import { readFileSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type {
  SourceFile,
  SourceRequest,
} from '../../src/modules/market-data/application/ports/source-file-provider.port.js';
import { ProcessImportRunUseCase } from '../../src/modules/market-data/application/use-cases/process-import-run/process-import-run.use-case.js';
import type { UpdateSourceGroup } from '../../src/modules/market-data/application/use-cases/start-import-run/import-run-task.js';
import { StartImportRunUseCase } from '../../src/modules/market-data/application/use-cases/start-import-run/start-import-run.use-case.js';
import { CdiRequestPlanner } from '../../src/modules/market-data/domain/services/cdi-request.planner.js';
import { UuidIdGenerator } from '../../src/modules/market-data/infrastructure/adapters/uuid-id-generator.adapter.js';
import {
  OFFICIAL_SOURCE_BASE_URLS,
  OfficialSourceFileProvider,
} from '../../src/modules/market-data/infrastructure/gateways/source-file.provider.js';
import { PrismaDownloadValidatorRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-download-validator.repository.js';
import { PrismaImportRunRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-import-run.repository.js';
import { PrismaMarketRecordsRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.js';
import { PrismaUploadPreviewRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-upload-preview.repository.js';
import { FileStorage } from '../../src/shared/infrastructure/files/file-storage.js';
import { HttpDownloader } from '../../src/shared/infrastructure/http/http-downloader.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { PrismaUnitOfWork } from '../../src/shared/infrastructure/prisma/transaction.js';
import { aQuoteRecord, buildCotahistZip } from '../builders/cotahist.builder.js';
import { localDate } from '../builders/dates.js';
import { fixturePath } from '../builders/fixtures.js';
import { removeTempFiles, writeTempFile } from '../builders/temp-file.js';
import { FakeUploadFileStore } from '../fakes/fake-upload-file.store.js';
import { FixedClock } from '../fakes/fixed-clock.js';
import { InMemoryDownloadValidatorRepository } from '../fakes/in-memory-download-validator.repository.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';
import { FakeSourceServer, fileWithEtag } from './support/fake-source-server.js';
import { clearMarketDataTables, dumpBusinessTables } from './support/market-data-tables.js';
import { createRealImportFile } from './support/real-import-file.js';

const ITR_PATH = '/dados/CIA_ABERTA/DOC/ITR/DADOS/itr_cia_aberta_2026.zip';
const ITR_REQUEST: SourceRequest = { kind: 'statements', statementType: 'QUARTERLY', year: 2026 };

const COTAHIST_PATH = '/InstDados/SerHist';
const dailyQuotes = (...days: readonly string[]): SourceRequest => ({
  kind: 'quotes',
  plan: { kind: 'daily', days: days.map(localDate) },
});

const ALL_REQUESTS: readonly SourceRequest[] = [
  { kind: 'companies' },
  { kind: 'tickers', year: 2026 },
  { kind: 'statements', statementType: 'QUARTERLY', year: 2026 },
  { kind: 'statements', statementType: 'ANNUAL', year: 2025 },
  { kind: 'quotes', plan: { kind: 'yearly', year: 2026 } },
  dailyQuotes('2026-10-27'),
  {
    kind: 'cdi',
    windows: CdiRequestPlanner.windows(localDate('2026-09-01'), localDate('2026-09-30')),
  },
];

describe('OfficialSourceFileProvider', () => {
  let directory: string;
  let server: FakeSourceServer;
  let validators: InMemoryDownloadValidatorRepository;
  let provider: OfficialSourceFileProvider;

  const downloader = () =>
    new HttpDownloader({ version: '1.0.0', directory, sleep: () => Promise.resolve() });

  const fetchFiles = async (request: SourceRequest): Promise<readonly SourceFile[]> => {
    const result = await provider.fetch(request);
    if (!result.ok) throw result.error;
    if (result.value.kind !== 'files') throw new Error(`sem arquivos: ${result.value.kind}`);
    return result.value.files;
  };

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'mf-source-'));
    server = new FakeSourceServer();
    await server.start();
    validators = new InMemoryDownloadValidatorRepository();
    provider = new OfficialSourceFileProvider({
      downloader: downloader(),
      validators,
      baseUrls: { cvm: server.baseUrl, b3: server.baseUrl, bcb: server.baseUrl },
    });
  });

  afterEach(async () => {
    await server.stop();
    await rm(directory, { recursive: true, force: true });
  });

  describe('DL-04 not modified', () => {
    it('returns not-modified and no file when the source answers 304 to the stored validators', async () => {
      server.routes.set(ITR_PATH, fileWithEtag('conteúdo', '"v1"'));
      const [file] = await fetchFiles(ITR_REQUEST);
      if (!file) throw new Error('sem arquivo');
      await provider.confirmImported(file);
      await rm(file.filePath);

      const second = await provider.fetch(ITR_REQUEST);

      expect(server.requests[1]?.headers['if-none-match']).toBe('"v1"');
      expect(second).toEqual({ ok: true, value: { kind: 'not-modified' } });
      expect(await readdir(directory)).toEqual([]);
    });

    it('downloads again when the previous file was not confirmed as imported', async () => {
      server.routes.set(ITR_PATH, fileWithEtag('conteúdo', '"v1"'));
      await fetchFiles(ITR_REQUEST);

      const [second] = await fetchFiles(ITR_REQUEST);

      expect(server.requests[1]?.headers['if-none-match']).toBeUndefined();
      expect(second?.fileName).toBe('itr_cia_aberta_2026.zip');
      expect(second?.importSource).toBe('CVM_QUARTERLY');
      expect(validators.validators.size).toBe(0);
    });
  });

  describe('DL-10 closed list of hosts', () => {
    /** Registra as URLs sem contatar nada: aqui os hosts são os reais de produção. */
    const productionUrls = async (): Promise<readonly string[]> => {
      const urls: string[] = [];
      const production = new OfficialSourceFileProvider({
        downloader: {
          download: (url) => {
            urls.push(url);
            return Promise.resolve({ ok: true, value: { kind: 'not-found' } });
          },
        },
        validators,
      });
      for (const request of ALL_REQUESTS) await production.fetch(request);
      return urls;
    };

    it('contacts exactly the hosts of 02-fontes-de-dados', async () => {
      const urls = await productionUrls();

      const hosts = new Set(urls.map((url) => new URL(url).host));

      expect([...hosts].sort()).toEqual([
        'api.bcb.gov.br',
        'bvmf.bmfbovespa.com.br',
        'dados.cvm.gov.br',
      ]);
      expect(Object.values(OFFICIAL_SOURCE_BASE_URLS)).toHaveLength(3);
    });

    it('builds the URLs of doc 02, including the prior-year FCA', async () => {
      expect(await productionUrls()).toEqual([
        'https://dados.cvm.gov.br/dados/CIA_ABERTA/CAD/DADOS/cad_cia_aberta.csv',
        'https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_2026.zip',
        'https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_2025.zip',
        'https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/ITR/DADOS/itr_cia_aberta_2026.zip',
        'https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2025.zip',
        'https://bvmf.bmfbovespa.com.br/InstDados/SerHist/COTAHIST_A2026.ZIP',
        'https://bvmf.bmfbovespa.com.br/InstDados/SerHist/COTAHIST_D27102026.ZIP',
        'https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados?formato=json&dataInicial=01/09/2026&dataFinal=30/09/2026',
      ]);
    });

    it('fails the source and never contacts a host that a redirect points to', async () => {
      const outside = new FakeSourceServer();
      await outside.start();
      server.routes.set(ITR_PATH, (response) => {
        response.writeHead(302, { location: `${outside.baseUrl}/fora.zip` }).end();
      });

      const result = await provider.fetch(ITR_REQUEST);

      await outside.stop();
      expect(result).toMatchObject({ ok: false, error: { code: 'DOWNLOAD_FAILED' } });
      expect(outside.requests).toEqual([]);
    });
  });

  describe('COT-09 daily file not found', () => {
    it('treats a 404 day as without trading and continues with the next day', async () => {
      server.routes.set(`${COTAHIST_PATH}/COTAHIST_D27102026.ZIP`, fileWithEtag('dia 27', '"27"'));

      const files = await fetchFiles(dailyQuotes('2026-10-26', '2026-10-27'));

      expect(server.requests.map((request) => request.path)).toEqual([
        `${COTAHIST_PATH}/COTAHIST_D26102026.ZIP`,
        `${COTAHIST_PATH}/COTAHIST_D27102026.ZIP`,
      ]);
      expect(files.map((file) => file.fileName)).toEqual(['COTAHIST_D27102026.ZIP']);
      expect(await readFile(files[0]?.filePath ?? '', 'utf8')).toBe('dia 27');
    });

    it('reports no new data, and not a failure, when every day returns 404', async () => {
      const result = await provider.fetch(dailyQuotes('2026-10-26', '2026-10-27'));

      expect(result).toEqual({ ok: true, value: { kind: 'no-new-data' } });
    });

    it('reports no new data when there is no day to ask for', async () => {
      const result = await provider.fetch(dailyQuotes());

      expect(result).toEqual({ ok: true, value: { kind: 'no-new-data' } });
      expect(server.requests).toEqual([]);
    });

    it('fails the whole source and removes the files already downloaded on a real error', async () => {
      server.routes.set(`${COTAHIST_PATH}/COTAHIST_D26102026.ZIP`, fileWithEtag('dia 26', '"26"'));
      server.routes.set(`${COTAHIST_PATH}/COTAHIST_D27102026.ZIP`, (response) => {
        response.writeHead(403).end();
      });

      const result = await provider.fetch(dailyQuotes('2026-10-26', '2026-10-27'));

      expect(result.ok).toBe(false);
      expect(await readdir(directory)).toEqual([]);
    });
  });

  describe('spec assumption on the FCA year', () => {
    const fca = (year: number) =>
      `/dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_${String(year)}.zip`;

    it('uses the prior year when the file of the current year returns 404', async () => {
      server.routes.set(fca(2025), fileWithEtag('fca 2025', '"f"'));

      const files = await fetchFiles({ kind: 'tickers', year: 2026 });

      expect(files.map((file) => file.fileName)).toEqual(['fca_cia_aberta_2025.zip']);
      expect(files[0]?.importSource).toBe('CVM_TICKERS');
    });

    it('reports not published when neither year exists', async () => {
      const result = await provider.fetch({ kind: 'tickers', year: 2026 });

      expect(result).toEqual({ ok: true, value: { kind: 'not-published' } });
    });
  });

  describe('BEN-01 CDI windows', () => {
    const sgsPath = (start: string, end: string) =>
      `/dados/serie/bcdata.sgs.12/dados?formato=json&dataInicial=${start}&dataFinal=${end}`;

    it('requests each window with SGS dates and keeps a fixed file name', async () => {
      server.routes.set(sgsPath('01/09/2026', '30/09/2026'), (response) => {
        response.writeHead(200).end('[]');
      });

      const files = await fetchFiles({
        kind: 'cdi',
        windows: CdiRequestPlanner.windows(localDate('2026-09-01'), localDate('2026-09-30')),
      });

      expect(files).toHaveLength(1);
      expect(files[0]).toMatchObject({
        importSource: 'BCB_CDI',
        fileName: 'sgs-12-cdi.json',
        receipt: undefined,
      });
    });

    it('treats a 404 for an empty window as no new points', async () => {
      const result = await provider.fetch({
        kind: 'cdi',
        windows: CdiRequestPlanner.windows(localDate('2026-10-30'), localDate('2026-10-30')),
      });

      expect(result).toEqual({ ok: true, value: { kind: 'no-new-data' } });
    });
  });
});

describe('Update run against a fake source server', () => {
  const clock = new FixedClock(localDate('2026-10-28'));
  let database: TestDatabase;
  let prisma: PrismaService;
  let directory: string;
  let server: FakeSourceServer;

  const runUpdate = async (group: UpdateSourceGroup) => {
    const runs = new PrismaImportRunRepository(prisma);
    const previews = new PrismaUploadPreviewRepository(prisma);
    const started = await new StartImportRunUseCase({
      runs,
      previews,
      ids: new UuidIdGenerator(),
      unitOfWork: new PrismaUnitOfWork(prisma),
      clock,
    }).execute({ kind: 'update', groups: [group] });
    if (!started.ok) throw started.error;
    await new ProcessImportRunUseCase({
      runs,
      importFile: createRealImportFile(prisma, { clock }),
      provider: new OfficialSourceFileProvider({
        downloader: new HttpDownloader({
          version: '1.0.0',
          directory: join(directory, 'downloads'),
          sleep: () => Promise.resolve(),
        }),
        validators: new PrismaDownloadValidatorRepository(prisma),
        baseUrls: { cvm: server.baseUrl, b3: server.baseUrl, bcb: server.baseUrl },
      }),
      rawFiles: new FileStorage(directory),
      records: new PrismaMarketRecordsRepository(prisma),
      previews,
      uploadFiles: new FakeUploadFileStore(),
      clock,
    }).execute(started.value);
    const finished = await runs.findById(started.value.runId);
    if (!finished) throw new Error('execução não gravada');
    return finished;
  };

  beforeAll(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
    directory = await mkdtemp(join(tmpdir(), 'mf-run-'));
    server = new FakeSourceServer();
    await server.start();
  });

  afterEach(async () => {
    await server.stop();
    await rm(directory, { recursive: true, force: true });
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  it('DL-04 imports on the first run and records NOT_MODIFIED on the second', async () => {
    server.routes.set(
      '/dados/CIA_ABERTA/CAD/DADOS/cad_cia_aberta.csv',
      fileWithEtag(readFileSync(fixturePath('cvm/cad_cia_aberta.csv')), '"cad-1"'),
    );

    const first = await runUpdate('cvm');
    const afterFirst = await dumpBusinessTables(prisma);
    const importsAfterFirst = await prisma.dataImport.count();
    const second = await runUpdate('cvm');

    expect(first.sources[0]).toMatchObject({ source: 'cad_cia_aberta.csv', result: 'SUCCEEDED' });
    expect(second.sources[0]).toMatchObject({
      source: 'cad_cia_aberta.csv',
      result: 'NOT_MODIFIED',
    });
    expect(await prisma.company.count()).toBeGreaterThan(0);
    expect(await dumpBusinessTables(prisma)).toEqual(afterFirst);
    expect(await prisma.dataImport.count()).toBe(importsAfterFirst);
    expect(await readdir(directory)).toContain('cad_cia_aberta.csv');
  });

  it('DL-04 downloads again on the next run when the previous import failed', async () => {
    const cadPath = '/dados/CIA_ABERTA/CAD/DADOS/cad_cia_aberta.csv';
    server.routes.set(cadPath, fileWithEtag('coluna errada\r\n', '"cad-ruim"'));
    const first = await runUpdate('cvm');

    server.routes.set(
      cadPath,
      fileWithEtag(readFileSync(fixturePath('cvm/cad_cia_aberta.csv')), '"cad-ruim"'),
    );
    const second = await runUpdate('cvm');

    expect(first.sources[0]).toMatchObject({ result: 'FAILED' });
    expect(second.sources[0]).toMatchObject({ result: 'SUCCEEDED' });
  });

  it('COT-09 imports the day that exists and does not fail the day that returns 404', async () => {
    await prisma.dailyQuote.create({
      data: {
        ticker: 'WEGE3',
        sessionDate: '2026-10-23',
        close: '45',
        volume: '1',
        tradeCount: 1,
        quantity: '1',
        specification: 'ON NM',
        isin: 'BRWEGEACNOR0',
      },
    });
    server.routes.set(
      `${COTAHIST_PATH}/COTAHIST_D27102026.ZIP`,
      fileWithEtag(readFileSync(fixturePath('b3/COTAHIST_D27102026.ZIP')), '"d27"'),
    );

    const finished = await runUpdate('quotes');

    expect(server.requests.map((request) => request.path)).toEqual([
      `${COTAHIST_PATH}/COTAHIST_D26102026.ZIP`,
      `${COTAHIST_PATH}/COTAHIST_D27102026.ZIP`,
      `${COTAHIST_PATH}/COTAHIST_D28102026.ZIP`,
    ]);
    expect(finished.sources).toMatchObject([{ source: 'COTAHIST', result: 'SUCCEEDED' }]);
    expect(finished.status).toBe('SUCCEEDED');
    const stored = await prisma.dailyQuote.findUnique({
      where: { ticker_sessionDate: { ticker: 'WEGE3', sessionDate: '2026-10-27' } },
    });
    expect(stored?.close).toBe('46.16');
  });

  describe('DL-14 failed daily COTAHIST import', () => {
    it('leaves no downloaded file behind for the later days', async () => {
      const seed = await writeTempFile(
        'COTAHIST_D23102026.ZIP',
        buildCotahistZip([aQuoteRecord({ date: '20261023' })]),
      );
      await createRealImportFile(prisma, { clock }).execute({
        source: 'B3_QUOTES',
        fileName: 'COTAHIST_D23102026.ZIP',
        filePath: seed,
      });
      const route = (day: string, body: Buffer | string) => {
        server.routes.set(`${COTAHIST_PATH}/COTAHIST_D${day}.ZIP`, fileWithEtag(body, `"${day}"`));
      };
      route('26102026', buildCotahistZip([aQuoteRecord({ date: '20261026' })]));
      route('27102026', 'não é um zip');
      route('28102026', buildCotahistZip([aQuoteRecord({ date: '20261028' })]));

      const finished = await runUpdate('quotes');

      expect(finished.status).toBe('FAILED');
      expect(await readdir(join(directory, 'downloads'))).toEqual([]);
      expect(await prisma.dailyQuote.count({ where: { sessionDate: '2026-10-28' } })).toBe(0);
      await removeTempFiles();
    });
  });
});
