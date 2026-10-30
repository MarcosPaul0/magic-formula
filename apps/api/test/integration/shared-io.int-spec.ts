import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { APP_VERSION } from '../../src/config/app-version.js';
import type { FileStorage } from '../../src/shared/infrastructure/files/file-storage.js';
import { HttpDownloader } from '../../src/shared/infrastructure/http/http-downloader.js';
import { FILE_STORAGE, HTTP_DOWNLOADER } from '../../src/shared/shared.tokens.js';
import {
  createTestApp,
  createTestDatabaseLocation,
  type TestApp,
  type TestDatabase,
} from './support/create-test-app.js';

describe('SharedModule file and download providers', () => {
  let scratch: TestDatabase;
  let testApp: TestApp;

  beforeEach(async () => {
    scratch = await createTestDatabaseLocation();
    testApp = await createTestApp({ env: { RAW_DATA_DIR: join(scratch.directory, 'raw') } });
  });

  afterEach(async () => {
    await testApp.close();
    await scratch.cleanup();
  });

  it('stores files under RAW_DATA_DIR', async () => {
    const storage = testApp.app.get<FileStorage>(FILE_STORAGE);
    const origin = join(scratch.directory, 'origem.csv');
    await writeFile(origin, 'conteúdo');

    const result = await storage.save(origin, 'a.csv');

    expect(result).toEqual({ ok: true, value: join(scratch.directory, 'raw', 'a.csv') });
    expect(await readFile(join(scratch.directory, 'raw', 'a.csv'), 'utf8')).toBe('conteúdo');
  });

  it('provides the downloader, with the version of the package for the User-Agent', async () => {
    const packageJson = await readFile(new URL('../../package.json', import.meta.url), 'utf8');

    expect(testApp.app.get(HTTP_DOWNLOADER)).toBeInstanceOf(HttpDownloader);
    expect(APP_VERSION).toBe((JSON.parse(packageJson) as { version: string }).version);
  });
});
