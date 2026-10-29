import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type TestApp } from './support/create-test-app.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

interface RequestLogLine {
  readonly level: number;
  readonly msg: string;
  readonly req?: { readonly id?: unknown; readonly url?: unknown };
}

describe('API-13 structured request logs', () => {
  let testApp: TestApp;
  let logLines: string[];

  beforeEach(async () => {
    logLines = [];
    testApp = await createTestApp({
      env: { LOG_LEVEL: 'info' },
      logDestination: { write: (line: string) => logLines.push(line) },
    });
  });

  afterEach(async () => {
    await testApp.close();
  });

  const requestLogsFor = (requestId: string): RequestLogLine[] =>
    logLines
      .map((line) => JSON.parse(line) as RequestLogLine)
      .filter((entry) => entry.req?.id === requestId);

  it('echoes the x-request-id sent by the client in the response header', async () => {
    const response = await request(testApp.baseUrl)
      .get('/api/health')
      .set('x-request-id', 'req-from-client-42');

    expect(response.headers['x-request-id']).toBe('req-from-client-42');
  });

  it('generates a UUID request id when the client sends none', async () => {
    const response = await request(testApp.baseUrl).get('/api/health');

    expect(response.headers['x-request-id']).toMatch(UUID);
  });

  it('writes each request log line as JSON carrying the request id', async () => {
    const response = await request(testApp.baseUrl).get('/api/health');
    const requestId = String(response.headers['x-request-id']);

    const entries = requestLogsFor(requestId);

    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      level: 30,
      msg: 'request completed',
      req: { id: requestId, url: '/api/health' },
    });
  });
});
