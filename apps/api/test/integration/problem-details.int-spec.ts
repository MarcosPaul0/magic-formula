import { Body, Controller, Get, Post } from '@nestjs/common';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';

import { ProblemDetailsSchema } from '@mf/contracts';

import { ZodValidationPipe } from '../../src/shared/presentation/http/zod-validation.pipe.js';
import { createTestApp, type TestApp } from './support/create-test-app.js';

const PROBLEM_JSON = /^application\/problem\+json/;
const INTERNAL_SECRET = 'segredo-interno-que-nao-pode-vazar';

const CreateSampleSchema = z.object({ name: z.string().min(1), size: z.number().int() });
type CreateSample = z.infer<typeof CreateSampleSchema>;

/** Controller só de teste: dispara as falhas que o filtro global precisa traduzir. */
@Controller('test-probe')
class ProbeController {
  @Get('boom')
  boom(): never {
    throw new Error(INTERNAL_SECRET);
  }

  @Post('samples')
  create(@Body(new ZodValidationPipe(CreateSampleSchema)) body: CreateSample): CreateSample {
    return body;
  }
}

describe('Problem Details over HTTP', () => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = await createTestApp({ controllers: [ProbeController] });
  });

  afterEach(async () => {
    await testApp.close();
  });

  describe('API-03 unknown route', () => {
    it('returns 404 application/problem+json with code NOT_FOUND', async () => {
      const response = await request(testApp.baseUrl).get('/api/v1/does-not-exist');

      expect(response.status).toBe(404);
      expect(response.headers['content-type']).toMatch(PROBLEM_JSON);
      const problem = ProblemDetailsSchema.parse(response.body);
      expect(problem).toMatchObject({
        type: '/problems/not-found',
        title: 'Recurso não encontrado',
        status: 404,
        code: 'NOT_FOUND',
      });
      expect(problem.detail).toContain('/api/v1/does-not-exist');
    });
  });

  describe('API-04 unexpected error', () => {
    it('returns 500 INTERNAL_ERROR with a pt-BR detail and no stack trace', async () => {
      const response = await request(testApp.baseUrl).get('/api/v1/test-probe/boom');

      expect(response.status).toBe(500);
      expect(response.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(response.body).toEqual({
        type: '/problems/internal-error',
        title: 'Erro interno',
        status: 500,
        detail: 'Erro interno inesperado. Tente novamente; se persistir, consulte os logs.',
        code: 'INTERNAL_ERROR',
      });
      expect(response.text).not.toContain(INTERNAL_SECRET);
      expect(response.text).not.toContain('.ts:');
    });
  });

  describe('API-05 invalid input', () => {
    it('returns 400 VALIDATION_ERROR listing each invalid field', async () => {
      const response = await request(testApp.baseUrl)
        .post('/api/v1/test-probe/samples')
        .send({ name: '', size: 'grande' });

      expect(response.status).toBe(400);
      expect(response.headers['content-type']).toMatch(PROBLEM_JSON);
      const problem = ProblemDetailsSchema.parse(response.body);
      expect(problem).toMatchObject({
        type: '/problems/validation-error',
        status: 400,
        code: 'VALIDATION_ERROR',
      });
      expect(problem.errors?.map((issue) => issue.path)).toEqual(['name', 'size']);
      expect(problem.errors?.every((issue) => issue.message.length > 0)).toBe(true);
    });

    it('passes valid input through to the handler', async () => {
      const response = await request(testApp.baseUrl)
        .post('/api/v1/test-probe/samples')
        .send({ name: 'WEGE3', size: 30 });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({ name: 'WEGE3', size: 30 });
    });
  });
});
