import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  type ImportRunStartedResponse,
  type ProblemDetails,
  type UploadPreviewResponse,
  UploadPreviewResponseSchema,
} from '@mf/contracts';

import { SOURCE_BASE_URLS } from '../../src/modules/market-data/market-data.tokens.js';
import { HttpDownloader } from '../../src/shared/infrastructure/http/http-downloader.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { CLOCK, HTTP_DOWNLOADER } from '../../src/shared/shared.tokens.js';
import { aQuoteRecord, COTAHIST_HEADER } from '../builders/cotahist.builder.js';
import { localDate } from '../builders/dates.js';
import { fixturePath } from '../builders/fixtures.js';
import { buildZip } from '../builders/zip-file.builder.js';
import { FixedClock } from '../fakes/fixed-clock.js';
import { createTestApp, type TestApp } from './support/create-test-app.js';
import { officialSourceRoutes, useRoutes, waitForRunEnd } from './support/data-import-api.js';
import { FakeSourceServer } from './support/fake-source-server.js';
import { clearMarketDataTables, dumpBusinessTables } from './support/market-data-tables.js';

const UPLOADS_URL = '/api/v1/data-imports/uploads';
const CONFIRMATIONS_URL = `${UPLOADS_URL}/confirmations`;
const TODAY = localDate('2026-10-28');
const ONE_MIB = 1024 * 1024;

function uploadForm(content: Uint8Array<ArrayBuffer>, fileName: string): FormData {
  const form = new FormData();
  form.append('file', new Blob([content]), fileName);
  return form;
}

async function postFile(
  baseUrl: string,
  content: Uint8Array<ArrayBuffer>,
  fileName: string,
): Promise<Response> {
  return fetch(`${baseUrl}${UPLOADS_URL}`, {
    method: 'POST',
    body: uploadForm(content, fileName),
  });
}

function postConfirmation(baseUrl: string, previewIds: readonly string[]): Promise<Response> {
  return fetch(`${baseUrl}${CONFIRMATIONS_URL}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ previewIds }),
  });
}

const fixtureBytes = (relativePath: string) =>
  new Uint8Array(readFileSync(fixturePath(relativePath)));

describe('data import upload routes', () => {
  let testApp: TestApp;
  let prisma: PrismaService;

  const rawDir = () => join(testApp.database.directory, 'raw');
  const tempFiles = async () => {
    const directory = join(rawDir(), 'uploads-tmp');
    return existsSync(directory) ? readdir(directory) : [];
  };
  const previewFiles = async () => {
    const directory = join(rawDir(), 'previews');
    return existsSync(directory) ? readdir(directory) : [];
  };
  const uploadFixture = async (relativePath: string, fileName = relativePath.split('/').at(-1)) => {
    const response = await postFile(
      testApp.baseUrl,
      fixtureBytes(relativePath),
      fileName ?? relativePath,
    );
    return { response, body: (await response.json()) as UploadPreviewResponse & ProblemDetails };
  };

  beforeAll(async () => {
    testApp = await createTestApp({
      overrides: [{ provide: CLOCK, useValue: new FixedClock(TODAY) }],
    });
    prisma = testApp.app.get(PrismaService);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
    await rm(join(rawDir(), 'previews'), { recursive: true, force: true });
  });

  afterAll(async () => {
    await testApp.close();
  });

  describe('UPL-03 POST uploads', () => {
    it('responds 201 with type, period and company count for an ITR', async () => {
      const { response, body } = await uploadFixture('cvm/itr_cia_aberta_2026.zip');

      expect(response.status).toBe(201);
      expect(UploadPreviewResponseSchema.safeParse(body).success).toBe(true);
      expect(body).toMatchObject({
        fileName: 'itr_cia_aberta_2026.zip',
        detectedType: 'CVM_QUARTERLY',
        coveredPeriod: { start: '2026-03-31', end: '2026-09-30' },
        companyCount: 3,
        tickerCount: null,
        warningCount: 0,
      });
    });

    it('responds with ticker count and the validation warnings for an FCA', async () => {
      const { body } = await uploadFixture('cvm/fca_cia_aberta_2026.zip');

      expect(body.detectedType).toBe('CVM_TICKERS');
      expect(body.tickerCount).toBeGreaterThan(0);
      expect(body.warningCount).toBe(3);
    });

    it('writes no business data', async () => {
      const before = await dumpBusinessTables(prisma);

      await uploadFixture('cvm/cad_cia_aberta.csv');

      expect(await dumpBusinessTables(prisma)).toEqual(before);
      expect(await prisma.uploadPreview.count()).toBe(1);
      expect(await prisma.dataImport.count()).toBe(0);
    });

    it('moves the file out of the multer folder and keeps it for the confirmation', async () => {
      const { body } = await uploadFixture('cvm/cad_cia_aberta.csv');

      expect(await tempFiles()).toEqual([]);
      expect(await previewFiles()).toContain(body.previewId);
    });

    it('decodes a UTF-8 original name', async () => {
      const { body } = await uploadFixture('b3/ibov2025.csv', 'ibov_março_2025.csv');

      expect(body.fileName).toBe('ibov_março_2025.csv');
      expect(body.detectedType).toBe('B3_IBOVESPA');
    });

    it('responds 400 naming the field when the request has no file', async () => {
      const response = await fetch(`${testApp.baseUrl}${UPLOADS_URL}`, {
        method: 'POST',
        body: new FormData(),
      });
      const problem = (await response.json()) as ProblemDetails;

      expect(response.status).toBe(400);
      expect(problem.errors).toEqual([{ path: 'file', message: 'Envie um arquivo.' }]);
    });
  });

  describe('UPL-06 and UPL-07 rejected files', () => {
    it('UPL-06 responds 422 naming both types and keeps no file', async () => {
      const { response, body } = await uploadFixture(
        'b3/COTAHIST_D27102026.ZIP',
        'itr_cia_aberta_2026.zip',
      );

      expect(response.status).toBe(422);
      expect(response.headers.get('content-type')).toContain('application/problem+json');
      expect(body.detail).toContain('ITR da CVM');
      expect(body.detail).toContain('COTAHIST da B3');
      expect(await tempFiles()).toEqual([]);
      expect(await previewFiles()).toEqual([]);
    });

    it('UPL-07 responds 422 in pt-BR for a corrupted ZIP and changes no table', async () => {
      const before = await dumpBusinessTables(prisma);

      const response = await postFile(
        testApp.baseUrl,
        new Uint8Array(randomBytes(128)),
        'itr_cia_aberta_2026.zip',
      );
      const problem = (await response.json()) as ProblemDetails;

      expect(response.status).toBe(422);
      expect(problem.detail).toMatch(/itr_cia_aberta_2026\.zip/);
      expect(await dumpBusinessTables(prisma)).toEqual(before);
      expect(await tempFiles()).toEqual([]);
      expect(await prisma.uploadPreview.count()).toBe(0);
    });
  });

  describe('UPL-07 ZIP with damaged content', () => {
    it('responds 422 ZIP_CORRUPTED for one flipped byte and changes no table', async () => {
      const name = 'COTAHIST_D27102026.TXT';
      const data = Buffer.from(`${COTAHIST_HEADER}\r\n${aQuoteRecord()}\r\n`, 'latin1');
      const zip = buildZip([{ name, data, isStored: true }]);
      const offset = 30 + name.length + COTAHIST_HEADER.length + 2 + 120;
      zip.writeUInt8(zip.readUInt8(offset) ^ 0x01, offset);
      const before = await dumpBusinessTables(prisma);

      const response = await postFile(
        testApp.baseUrl,
        new Uint8Array(zip),
        'COTAHIST_D27102026.ZIP',
      );
      const problem = (await response.json()) as ProblemDetails;

      expect(response.status).toBe(422);
      expect(problem.code).toBe('ZIP_CORRUPTED');
      expect(await dumpBusinessTables(prisma)).toEqual(before);
      expect(await prisma.uploadPreview.count()).toBe(0);
    });
  });

  describe('UPL-14 file name', () => {
    it.each([
      ['exceeds 255 characters', `${'a'.repeat(300)}.csv`],
      ['has no usable base name', '..'],
    ])('responds 422 and stores nothing when the name %s', async (_case, fileName) => {
      const { response, body } = await uploadFixture('cvm/cad_cia_aberta.csv', fileName);

      expect(response.status).toBe(422);
      expect(body.code).toBe('MARKET_DATA_INVALID_FILE_NAME');
      expect(await previewFiles()).toEqual([]);
      expect(await tempFiles()).toEqual([]);
      expect(await prisma.uploadPreview.count()).toBe(0);
    });

    it('keeps storing a name with folders under its base name, inside the preview folder', async () => {
      const { response, body } = await uploadFixture(
        'cvm/cad_cia_aberta.csv',
        '../../cad_cia_aberta.csv',
      );

      expect(response.status).toBe(201);
      expect(body.fileName).toBe('cad_cia_aberta.csv');
    });
  });

  describe('UPL-08 file over the limit', () => {
    it(
      'responds 413 with Problem Details and leaves no temporary file',
      { timeout: 180_000 },
      async () => {
        const { port } = new URL(testApp.baseUrl);
        const boundary = 'limite-de-envio';
        const head =
          `--${boundary}\r\nContent-Disposition: form-data; name="file"; ` +
          'filename="cad_cia_aberta.csv"\r\nContent-Type: text/csv\r\n\r\n';
        const chunk = Buffer.alloc(ONE_MIB, 0x61);

        const { status, body } = await new Promise<{ status: number; body: string }>(
          (resolve, reject) => {
            const client = request({
              host: '127.0.0.1',
              port,
              path: UPLOADS_URL,
              method: 'POST',
              headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
            });
            let remaining = 601;
            let hasResponded = false;
            const send = (): void => {
              while (remaining > 0 && !hasResponded) {
                remaining -= 1;
                if (!client.write(chunk)) {
                  client.once('drain', send);
                  return;
                }
              }
              client.end(`\r\n--${boundary}--\r\n`);
            };
            client.on('response', (response) => {
              hasResponded = true;
              const parts: Buffer[] = [];
              response.on('data', (part: Buffer) => parts.push(part));
              response.on('end', () => {
                resolve({
                  status: response.statusCode ?? 0,
                  body: Buffer.concat(parts).toString('utf8'),
                });
              });
            });
            client.on('error', reject);
            client.write(head);
            send();
          },
        );
        const problem = JSON.parse(body) as ProblemDetails;

        expect(status).toBe(413);
        expect(problem.code).toBe('MARKET_DATA_UPLOAD_TOO_LARGE');
        expect(problem.detail).toContain('600 MB');
        expect(await tempFiles()).toEqual([]);
      },
    );
  });

  describe('UPL-05 DELETE uploads', () => {
    it('responds 204 and deletes the stored upload and the preview', async () => {
      const { body } = await uploadFixture('cvm/cad_cia_aberta.csv');

      const response = await fetch(`${testApp.baseUrl}${UPLOADS_URL}/${body.previewId}`, {
        method: 'DELETE',
      });

      expect(response.status).toBe(204);
      expect(await previewFiles()).toEqual([]);
      expect(await prisma.uploadPreview.count()).toBe(0);
    });

    it('responds 404 when the preview does not exist', async () => {
      const response = await fetch(`${testApp.baseUrl}${UPLOADS_URL}/nao-existe`, {
        method: 'DELETE',
      });

      expect(response.status).toBe(404);
    });
  });

  describe('UPL-04 POST confirmations', () => {
    it('responds 202, imports the file and records the result per file', async () => {
      const { body } = await uploadFixture('cvm/cad_cia_aberta.csv');

      const response = await postConfirmation(testApp.baseUrl, [body.previewId]);
      const { runId } = (await response.json()) as ImportRunStartedResponse;
      const finished = await waitForRunEnd(testApp.baseUrl, runId);

      expect(response.status).toBe(202);
      expect(finished.sources).toMatchObject([
        { source: 'cad_cia_aberta.csv', result: 'SUCCEEDED' },
      ]);
      expect(await prisma.company.count()).toBeGreaterThan(0);
      expect(await prisma.dataImport.count()).toBe(1);
      expect(await prisma.uploadPreview.count()).toBe(0);
      expect(await previewFiles()).toEqual([]);
    });

    it('responds 400 for an empty list', async () => {
      const response = await postConfirmation(testApp.baseUrl, []);

      expect(response.status).toBe(400);
    });
  });

  describe('UPL-13 confirmation of an unknown or expired preview', () => {
    it('responds 404 with MARKET_DATA_PREVIEW_NOT_FOUND for an unknown id', async () => {
      const response = await postConfirmation(testApp.baseUrl, ['nao-existe']);
      const problem = (await response.json()) as ProblemDetails;

      expect(response.status).toBe(404);
      expect(problem.code).toBe('MARKET_DATA_PREVIEW_NOT_FOUND');
    });

    it('responds 404 with MARKET_DATA_PREVIEW_NOT_FOUND for a preview older than 24 hours', async () => {
      const { body } = await uploadFixture('cvm/cad_cia_aberta.csv');
      await prisma.uploadPreview.update({
        where: { id: body.previewId },
        data: { createdAt: new Date('2026-10-26T12:00:00.000Z') },
      });

      const response = await postConfirmation(testApp.baseUrl, [body.previewId]);
      const problem = (await response.json()) as ProblemDetails;

      expect(response.status).toBe(404);
      expect(problem.code).toBe('MARKET_DATA_PREVIEW_NOT_FOUND');
    });
  });
});

describe('UPL-11 upload and download equivalence', () => {
  /** O CDI não aceita upload (design): fica de fora nos dois caminhos, e a fonte falha com 404. */
  const SAME_FILES = [
    'cvm/cad_cia_aberta.csv',
    'cvm/fca_cia_aberta_2026.zip',
    'cvm/itr_cia_aberta_2026.zip',
    'cvm/dfp_cia_aberta_2025.zip',
    'b3/COTAHIST_D27102026.ZIP',
  ];
  let server: FakeSourceServer;
  let downloads: string;
  let viaDownload: TestApp | undefined;
  let viaUpload: TestApp | undefined;

  beforeEach(async () => {
    downloads = await mkdtemp(join(tmpdir(), 'mf-upl11-'));
    server = new FakeSourceServer();
    await server.start();
  });

  afterEach(async () => {
    await viaDownload?.close();
    await viaUpload?.close();
    await server.stop();
    await rm(downloads, { recursive: true, force: true });
  });

  const clockOverride = { provide: CLOCK, useValue: new FixedClock(TODAY) };

  it(
    'ends with identical business tables on two empty databases',
    { timeout: 60_000 },
    async () => {
      const routes = new Map(officialSourceRoutes());
      for (const path of routes.keys()) if (path.includes('bcdata.sgs')) routes.delete(path);
      useRoutes(server, routes);
      viaDownload = await createTestApp({
        overrides: [
          clockOverride,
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
        ],
      });
      viaUpload = await createTestApp({ overrides: [clockOverride] });

      const update = await fetch(`${viaDownload.baseUrl}/api/v1/data-imports/updates`, {
        method: 'POST',
      });
      const { runId } = (await update.json()) as ImportRunStartedResponse;
      await waitForRunEnd(viaDownload.baseUrl, runId);
      const previewIds: string[] = [];
      for (const file of SAME_FILES) {
        const uploaded = await postFile(
          viaUpload.baseUrl,
          fixtureBytes(file),
          file.split('/').at(-1) ?? file,
        );
        const { previewId } = (await uploaded.json()) as UploadPreviewResponse;
        previewIds.push(previewId);
      }
      const confirmation = await postConfirmation(viaUpload.baseUrl, previewIds);
      const started = (await confirmation.json()) as ImportRunStartedResponse;
      await waitForRunEnd(viaUpload.baseUrl, started.runId);

      const downloaded = await dumpBusinessTables(viaDownload.app.get(PrismaService));
      const uploaded = await dumpBusinessTables(viaUpload.app.get(PrismaService));
      expect(uploaded).toEqual(downloaded);
      expect(uploaded['market_data_company']?.length).toBeGreaterThan(0);
      expect(uploaded['market_data_ticker_listing']?.length).toBeGreaterThan(0);
      expect(uploaded['market_data_financial_statement']?.length).toBeGreaterThan(0);
      expect(uploaded['market_data_daily_quote']?.length).toBeGreaterThan(0);
    },
  );
});
