import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { createTestApp, type TestApp } from './support/create-test-app.js';

const INDEX_HTML = '<!doctype html><html lang="pt-BR"><title>Fórmula Mágica B3</title></html>';
const ASSET_JS = 'console.log("app shell");';

describe('API-15 serving the built web', () => {
  let webDistDir: string;
  let testApp: TestApp;

  beforeAll(async () => {
    webDistDir = await mkdtemp(join(tmpdir(), 'mf-web-dist-'));
    await mkdir(join(webDistDir, 'assets'));
    await writeFile(join(webDistDir, 'index.html'), INDEX_HTML);
    await writeFile(join(webDistDir, 'assets', 'app.js'), ASSET_JS);
  });

  afterAll(async () => {
    await rm(webDistDir, { recursive: true, force: true });
  });

  afterEach(async () => {
    await testApp.close();
  });

  const startIn = async (nodeEnv: string) => {
    testApp = await createTestApp({ env: { NODE_ENV: nodeEnv, WEB_DIST_DIR: webDistDir } });
  };

  describe('in production', () => {
    it('serves index.html at /', async () => {
      await startIn('production');

      const response = await request(testApp.baseUrl).get('/');

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toMatch(/^text\/html/);
      expect(response.text).toBe(INDEX_HTML);
    });

    it('falls back to index.html for a client-side route', async () => {
      await startIn('production');

      const response = await request(testApp.baseUrl).get('/ranking');

      expect(response.status).toBe(200);
      expect(response.text).toBe(INDEX_HTML);
    });

    it('serves the built static assets', async () => {
      await startIn('production');

      const response = await request(testApp.baseUrl).get('/assets/app.js');

      expect(response.status).toBe(200);
      expect(response.text).toBe(ASSET_JS);
    });

    it('keeps unknown /api paths as 404 problem+json instead of the SPA', async () => {
      await startIn('production');

      const response = await request(testApp.baseUrl).get('/api/x');

      expect(response.status).toBe(404);
      expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
      expect(response.body).toMatchObject({ code: 'NOT_FOUND', status: 404 });
    });

    it('still answers the API health endpoint', async () => {
      await startIn('production');

      const response = await request(testApp.baseUrl).get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ok', database: 'up' });
    });
  });

  describe('outside production', () => {
    it('does not serve the web at /', async () => {
      await startIn('development');

      const response = await request(testApp.baseUrl).get('/');

      expect(response.status).toBe(404);
      expect(response.text).not.toContain(INDEX_HTML);
    });
  });
});
