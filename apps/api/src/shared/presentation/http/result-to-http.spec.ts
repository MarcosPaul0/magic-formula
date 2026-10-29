import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { ProblemDetailsSchema } from '@mf/contracts';
import { DomainError, err, ok } from '@mf/shared-kernel';

import { resultToHttp } from './result-to-http.js';

class TestDomainError extends DomainError {
  public constructor(code: string, message: string) {
    super(code, message);
  }
}

function thrownBy(run: () => unknown): HttpException {
  try {
    run();
  } catch (error) {
    if (error instanceof HttpException) return error;
    throw error;
  }
  throw new Error('resultToHttp deveria ter lançado HttpException');
}

describe('API-06 resultToHttp', () => {
  it('returns the value of an Ok', () => {
    const result = ok({ planId: 'plan-1' });

    const value = resultToHttp(result);

    expect(value).toEqual({ planId: 'plan-1' });
  });

  it('maps a *_NOT_FOUND code to 404 Problem Details with the error code and message', () => {
    const error = new TestDomainError('PLAN_NOT_FOUND', 'Plano não encontrado. Confira o id.');

    const exception = thrownBy(() => resultToHttp(err(error)));

    expect(exception.getStatus()).toBe(404);
    expect(exception.getResponse()).toEqual({
      type: '/problems/plan-not-found',
      title: 'Recurso não encontrado',
      status: 404,
      detail: 'Plano não encontrado. Confira o id.',
      code: 'PLAN_NOT_FOUND',
    });
  });

  it('maps a *_CONFLICT code to 409', () => {
    const error = new TestDomainError('TRANCHE_ALREADY_PURCHASED_CONFLICT', 'Lote já comprado.');

    const exception = thrownBy(() => resultToHttp(err(error)));

    expect(exception.getStatus()).toBe(409);
    expect(exception.getResponse()).toMatchObject({
      status: 409,
      code: 'TRANCHE_ALREADY_PURCHASED_CONFLICT',
      detail: 'Lote já comprado.',
    });
  });

  it('maps any other code to 422', () => {
    const error = new TestDomainError(
      'PORTFOLIO_INVALID_SIZE',
      'Tamanho da carteira deve estar entre 20 e 30 ações (livro p. 102).',
    );

    const exception = thrownBy(() => resultToHttp(err(error)));

    expect(exception.getStatus()).toBe(422);
    expect(exception.getResponse()).toMatchObject({
      status: 422,
      code: 'PORTFOLIO_INVALID_SIZE',
      detail: 'Tamanho da carteira deve estar entre 20 e 30 ações (livro p. 102).',
    });
  });

  it('produces a body that satisfies the ProblemDetails contract', () => {
    const error = new TestDomainError('PORTFOLIO_INVALID_SIZE', 'Tamanho inválido.');

    const exception = thrownBy(() => resultToHttp(err(error)));

    expect(ProblemDetailsSchema.safeParse(exception.getResponse()).success).toBe(true);
  });
});
