import { describe, expect, it } from 'vitest';

import { ProblemDetailsSchema } from './problem-details.js';

const notFound = {
  type: '/problems/not-found',
  title: 'Recurso não encontrado',
  status: 404,
  detail: 'A rota GET /api/nao-existe não existe.',
  code: 'NOT_FOUND',
};

describe('API-03 ProblemDetailsSchema', () => {
  it('accepts a body with type, title, status, detail and code', () => {
    const result = ProblemDetailsSchema.safeParse(notFound);

    expect(result.success).toBe(true);
  });

  it.each(['type', 'title', 'status', 'detail', 'code'])('rejects a body without %s', (field) => {
    const body = Object.fromEntries(Object.entries(notFound).filter(([key]) => key !== field));

    const result = ProblemDetailsSchema.safeParse(body);

    expect(result.success).toBe(false);
  });

  it('rejects a status outside the HTTP error range', () => {
    const body = { ...notFound, status: 200 };

    const result = ProblemDetailsSchema.safeParse(body);

    expect(result.success).toBe(false);
  });
});

describe('API-05 ProblemDetailsSchema', () => {
  it('accepts an errors list of {path, message}', () => {
    const body = {
      ...notFound,
      status: 400,
      code: 'VALIDATION_ERROR',
      errors: [{ path: 'targetPortfolioSize', message: 'Informe um número entre 20 e 30.' }],
    };

    const result = ProblemDetailsSchema.safeParse(body);

    expect(result.success).toBe(true);
  });

  it('rejects an error item without message', () => {
    const body = { ...notFound, status: 400, errors: [{ path: 'targetPortfolioSize' }] };

    const result = ProblemDetailsSchema.safeParse(body);

    expect(result.success).toBe(false);
  });
});
