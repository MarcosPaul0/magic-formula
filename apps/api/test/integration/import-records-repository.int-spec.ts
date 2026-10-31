import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ImportRun } from '../../src/modules/market-data/domain/model/import-run.aggregate.js';
import { UploadPreview } from '../../src/modules/market-data/domain/model/upload-preview.entity.js';
import { PrismaDataImportRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-data-import.repository.js';
import { PrismaDownloadValidatorRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-download-validator.repository.js';
import { PrismaImportRunRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-import-run.repository.js';
import { PrismaUploadPreviewRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-upload-preview.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import {
  aDataImport,
  anImportRun,
  FINISHED_AT,
  STARTED_AT,
} from '../builders/import-records.builder.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

function unwrapOk(result: { readonly ok: boolean }): void {
  expect(result.ok).toBe(true);
}

describe('Import records repositories', () => {
  let database: TestDatabase;
  let prisma: PrismaService;

  beforeAll(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  describe('PrismaDataImportRepository', () => {
    it('stores every audit field of a finished import', async () => {
      const repository = new PrismaDataImportRepository(prisma);
      const dataImport = aDataImport();
      unwrapOk(dataImport.fail('Layout do arquivo mudou'));

      await repository.save(dataImport);

      expect(await prisma.dataImport.findMany()).toEqual([
        {
          id: 'import-1',
          source: 'CVM_QUARTERLY',
          fileName: 'itr_cia_aberta_2026.zip',
          sha256: 'abc123',
          importedAt: STARTED_AT,
          recordCount: 0,
          parserVersion: 'cvm-statement@1',
          result: 'FAILED',
          errorMessage: 'Layout do arquivo mudou',
        },
      ]);
    });

    it('recognizes a hash only after a SUCCEEDED import', async () => {
      const repository = new PrismaDataImportRepository(prisma);
      const dataImport = aDataImport();
      await repository.save(dataImport);
      expect(await repository.hasSucceededWithHash('abc123', 'cvm-statement@1')).toBe(false);

      unwrapOk(dataImport.succeed(7));
      await repository.save(dataImport);

      expect(await repository.hasSucceededWithHash('abc123', 'cvm-statement@1')).toBe(true);
      expect(await repository.hasSucceededWithHash('other', 'cvm-statement@1')).toBe(false);
      expect(await repository.hasSucceededWithHash('abc123', 'cvm-statement@2')).toBe(false);
      expect(await prisma.dataImport.count()).toBe(1);
    });
  });

  describe('PrismaImportRunRepository', () => {
    it('stores a run with its sources and restores it after each change', async () => {
      const repository = new PrismaImportRunRepository(prisma);
      const run = anImportRun();
      await repository.save(run);

      unwrapOk(run.beginSource('cad'));
      unwrapOk(run.completeSource('cad', 'FAILED', 'Fonte fora do ar'));
      await repository.save(run);

      const restored = await repository.findById('run-1');
      expect(restored?.status).toBe('RUNNING');
      expect(restored?.startedAt).toEqual(STARTED_AT);
      expect(restored?.finishedAt).toBeUndefined();
      expect(restored?.sources).toEqual([
        {
          id: 'cad',
          source: 'cad_cia_aberta.csv',
          result: 'FAILED',
          message: 'Fonte fora do ar',
        },
        {
          id: 'itr',
          source: 'itr_cia_aberta_2026.zip',
          result: 'PENDING',
          message: undefined,
        },
      ]);
    });

    it('lists only the running runs, and no longer after they finish', async () => {
      const repository = new PrismaImportRunRepository(prisma);
      const run = ImportRun.start({ id: 'run-2', startedAt: STARTED_AT, sources: [] });
      await repository.save(run);
      expect((await repository.findRunning()).map((found) => found.id)).toEqual(['run-2']);

      unwrapOk(run.finish(FINISHED_AT));
      await repository.save(run);

      expect(await repository.findRunning()).toEqual([]);
      expect((await repository.findById('run-2'))?.finishedAt).toEqual(FINISHED_AT);
      expect(await repository.findById('unknown')).toBeUndefined();
    });
  });

  describe('PrismaDownloadValidatorRepository', () => {
    it('stores and overwrites the validators of a URL', async () => {
      const repository = new PrismaDownloadValidatorRepository(prisma);
      const url = 'http://source.test/file.zip';
      expect(await repository.find(url)).toBeUndefined();

      await repository.save(url, { etag: '"a"', lastModified: undefined });
      await repository.save(url, { etag: '"b"', lastModified: 'Tue, 27 Oct 2026 10:00:00 GMT' });

      expect(await repository.find(url)).toEqual({
        etag: '"b"',
        lastModified: 'Tue, 27 Oct 2026 10:00:00 GMT',
      });
    });
  });

  describe('PrismaUploadPreviewRepository', () => {
    it('stores, finds, lists and deletes a preview', async () => {
      const repository = new PrismaUploadPreviewRepository(prisma);
      const preview = UploadPreview.of({
        id: 'preview-1',
        fileName: 'cad_cia_aberta.csv',
        storedPath: '/raw/previews/preview-1/cad_cia_aberta.csv',
        detectedType: 'CVM_COMPANIES',
        createdAt: STARTED_AT,
      });

      await repository.save(preview);

      const found = await repository.findById('preview-1');
      expect(found?.fileName).toBe('cad_cia_aberta.csv');
      expect(found?.storedPath).toBe('/raw/previews/preview-1/cad_cia_aberta.csv');
      expect(found?.detectedType).toBe('CVM_COMPANIES');
      expect(found?.createdAt).toEqual(STARTED_AT);
      expect(await repository.findAll()).toHaveLength(1);

      await repository.delete('preview-1');

      expect(await repository.findById('preview-1')).toBeUndefined();
    });
  });
});
