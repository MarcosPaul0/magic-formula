import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';

import { createTestApp, type TestApp } from './support/create-test-app.js';

describe('API-14 OpenAPI docs', () => {
  let testApp: TestApp;

  afterEach(async () => {
    await testApp.close();
  });

  it('serves the Swagger UI at /api/docs outside production', async () => {
    testApp = await createTestApp({ env: { NODE_ENV: 'test' } });

    const response = await request(testApp.baseUrl).get('/api/docs');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/^text\/html/);
    expect(response.text).toContain('swagger-ui');
  });

  it('documents the health endpoint in the OpenAPI document outside production', async () => {
    testApp = await createTestApp({ env: { NODE_ENV: 'development' } });

    const response = await request(testApp.baseUrl).get('/api/docs-json');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ paths: { '/api/health': { get: {} } } });
  });

  it('does not serve /api/docs in production', async () => {
    testApp = await createTestApp({ env: { NODE_ENV: 'production' } });

    const response = await request(testApp.baseUrl).get('/api/docs');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
  });
});
