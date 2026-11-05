import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { DataStatusResponseSchema } from '@mf/contracts';

import { apiRequest, apiRequestWithStatus, apiSend } from './api-client';

import { server } from '@/test/msw-server';

const STATUS_URL = 'http://localhost:3000/api/v1/data-imports/status';
const STATUS = {
  isEmpty: true,
  lastSession: null,
  lastStatementReceivedAt: null,
  lastCadastreImportDate: null,
  isQuotesStale: false,
  isStatementsStale: false,
};

describe('apiRequest', () => {
  it('returns the body validated by the schema', async () => {
    server.use(http.get(STATUS_URL, () => HttpResponse.json(STATUS)));

    const body = await apiRequest('/api/v1/data-imports/status', DataStatusResponseSchema);

    expect(body).toEqual(STATUS);
  });

  it('rejects a body outside the contract', async () => {
    server.use(http.get(STATUS_URL, () => HttpResponse.json({ isEmpty: 'sim' })));

    const request = apiRequest('/api/v1/data-imports/status', DataStatusResponseSchema);

    await expect(request).rejects.toThrow();
  });

  it('throws an ApiError with the detail and the code of the Problem Details', async () => {
    server.use(
      http.get(STATUS_URL, () =>
        HttpResponse.json(
          {
            type: '/problems/x',
            title: 'Conflito',
            status: 409,
            detail: 'Aguarde o fim da atualização.',
            code: 'MARKET_DATA_UPDATE_CONFLICT',
          },
          { status: 409 },
        ),
      ),
    );

    const request = apiRequest('/api/v1/data-imports/status', DataStatusResponseSchema);

    await expect(request).rejects.toMatchObject({
      status: 409,
      message: 'Aguarde o fim da atualização.',
      problem: { code: 'MARKET_DATA_UPDATE_CONFLICT' },
    });
  });

  it('falls back to a pt-BR message when the error is not a Problem Details', async () => {
    server.use(http.get(STATUS_URL, () => new HttpResponse('Bad gateway', { status: 502 })));

    const request = apiRequest('/api/v1/data-imports/status', DataStatusResponseSchema);

    await expect(request).rejects.toMatchObject({
      status: 502,
      message: 'A API não respondeu como esperado. Tente novamente.',
    });
  });
});

describe('apiSend', () => {
  it('resolves on 204', async () => {
    server.use(http.delete(STATUS_URL, () => new HttpResponse(null, { status: 204 })));

    await expect(
      apiSend('/api/v1/data-imports/status', { method: 'DELETE' }),
    ).resolves.toBeUndefined();
  });
});

describe('apiRequestWithStatus', () => {
  it('returns the HTTP status with the body validated by the schema', async () => {
    server.use(http.get(STATUS_URL, () => HttpResponse.json(STATUS, { status: 201 })));

    const response = await apiRequestWithStatus(
      '/api/v1/data-imports/status',
      DataStatusResponseSchema,
    );

    expect(response).toEqual({ status: 201, body: STATUS });
  });
});
