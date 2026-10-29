import type { ArgumentsHost } from '@nestjs/common';
import { HttpException, NotFoundException } from '@nestjs/common';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host.js';
import { describe, expect, it } from 'vitest';

import { ProblemDetailsSchema } from '@mf/contracts';

import { type ErrorLogger, ProblemDetailsFilter } from './problem-details.filter.js';
import { ValidationProblem } from './validation-problem.js';

interface SentResponse {
  status: number | undefined;
  headers: Record<string, string>;
  body: unknown;
}

/** ArgumentsHost HTTP real com request/response mínimos: só o que o filtro usa do Express. */
function httpHost(method: string, url: string): { host: ArgumentsHost; sent: SentResponse } {
  const sent: SentResponse = { status: undefined, headers: {}, body: undefined };
  const response = {
    status(code: number) {
      sent.status = code;
      return response;
    },
    setHeader(name: string, value: string) {
      sent.headers[name.toLowerCase()] = value;
      return response;
    },
    json(body: unknown) {
      sent.body = body;
      return response;
    },
  };
  return { host: new ExecutionContextHost([{ method, url }, response]), sent };
}

class RecordingLogger implements ErrorLogger {
  readonly entries: { message: string; stack: string | undefined }[] = [];

  error(message: string, stack?: string): void {
    this.entries.push({ message, stack });
  }
}

describe('API-03 ProblemDetailsFilter', () => {
  it('turns a 404 into application/problem+json with code NOT_FOUND', () => {
    const { host, sent } = httpHost('GET', '/api/nao-existe');

    new ProblemDetailsFilter(new RecordingLogger()).catch(
      new NotFoundException('Cannot GET /api/nao-existe'),
      host,
    );

    expect(sent.status).toBe(404);
    expect(sent.headers['content-type']).toBe('application/problem+json');
    expect(sent.body).toEqual({
      type: '/problems/not-found',
      title: 'Recurso não encontrado',
      status: 404,
      detail: 'Recurso não encontrado: GET /api/nao-existe. Confira o endereço.',
      code: 'NOT_FOUND',
    });
    expect(ProblemDetailsSchema.safeParse(sent.body).success).toBe(true);
  });
});

describe('API-04 ProblemDetailsFilter', () => {
  it('turns an unexpected error into 500 INTERNAL_ERROR with a pt-BR detail and no stack', () => {
    const { host, sent } = httpHost('POST', '/api/v1/boom');
    const failure = new Error('SQLITE_BUSY: database is locked');

    new ProblemDetailsFilter(new RecordingLogger()).catch(failure, host);

    expect(sent.status).toBe(500);
    expect(sent.headers['content-type']).toBe('application/problem+json');
    expect(sent.body).toEqual({
      type: '/problems/internal-error',
      title: 'Erro interno',
      status: 500,
      detail: 'Erro interno inesperado. Tente novamente; se persistir, consulte os logs.',
      code: 'INTERNAL_ERROR',
    });
    const serialized = JSON.stringify(sent.body);
    expect(serialized).not.toContain('SQLITE_BUSY');
    expect(serialized).not.toContain('at ');
  });

  it('logs the unexpected error with its stack', () => {
    const { host } = httpHost('POST', '/api/v1/boom');
    const failure = new Error('SQLITE_BUSY: database is locked');
    const logger = new RecordingLogger();

    new ProblemDetailsFilter(logger).catch(failure, host);

    expect(logger.entries).toEqual([
      { message: 'Erro não tratado em POST /api/v1/boom', stack: failure.stack },
    ]);
  });
});

describe('API-05 ProblemDetailsFilter', () => {
  it('sends a ValidationProblem as 400 VALIDATION_ERROR with its errors', () => {
    const { host, sent } = httpHost('POST', '/api/v1/portfolio-plans');
    const errors = [{ path: 'targetPortfolioSize', message: 'Informe um número entre 20 e 30.' }];

    new ProblemDetailsFilter(new RecordingLogger()).catch(new ValidationProblem(errors), host);

    expect(sent.status).toBe(400);
    expect(sent.headers['content-type']).toBe('application/problem+json');
    expect(sent.body).toMatchObject({ status: 400, code: 'VALIDATION_ERROR', errors });
    expect(ProblemDetailsSchema.safeParse(sent.body).success).toBe(true);
  });
});

describe('API-06 ProblemDetailsFilter', () => {
  it('sends the Problem Details body of an HttpException unchanged', () => {
    const { host, sent } = httpHost('GET', '/api/v1/portfolio-plans/plan-9');
    const problem = {
      type: '/problems/plan-not-found',
      title: 'Recurso não encontrado',
      status: 404,
      detail: 'Plano não encontrado. Confira o id.',
      code: 'PLAN_NOT_FOUND',
    };

    new ProblemDetailsFilter(new RecordingLogger()).catch(new HttpException(problem, 404), host);

    expect(sent.status).toBe(404);
    expect(sent.body).toEqual(problem);
  });
});
