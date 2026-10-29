import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';

import { HealthResponseSchema } from '@mf/contracts';

import { DATABASE_PROBE } from '../../src/shared/shared.tokens.js';
import { createTestApp, type TestApp } from './support/create-test-app.js';

describe('Health endpoint', () => {
  let testApp: TestApp;

  afterEach(async () => {
    await testApp.close();
  });

  describe('API-01 database reachable', () => {
    it('returns 200 with status ok and database up, valid against HealthResponse', async () => {
      testApp = await createTestApp();

      const response = await request(testApp.baseUrl).get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ok', database: 'up' });
      expect(HealthResponseSchema.safeParse(response.body).success).toBe(true);
    });
  });

  describe('API-02 database unreachable', () => {
    it('returns 503 with status error and database down', async () => {
      const unreachableDatabase = {
        ping: () => Promise.reject(new Error('SQLITE_CANTOPEN: unable to open database file')),
      };
      testApp = await createTestApp({
        overrides: [{ provide: DATABASE_PROBE, useValue: unreachableDatabase }],
      });

      const response = await request(testApp.baseUrl).get('/api/health');

      expect(response.status).toBe(503);
      expect(response.body).toEqual({ status: 'error', database: 'down' });
      expect(HealthResponseSchema.safeParse(response.body).success).toBe(true);
    });
  });
});
