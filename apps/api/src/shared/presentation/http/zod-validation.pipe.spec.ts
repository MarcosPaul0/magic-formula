import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { ProblemDetailsSchema } from '@mf/contracts';

import { ValidationProblem } from './validation-problem.js';
import { ZodValidationPipe } from './zod-validation.pipe.js';

const CreatePlanSchema = z.object({
  targetPortfolioSize: z.number().int().min(20, 'Informe um tamanho de carteira entre 20 e 30.'),
  settings: z.object({ trancheIntervalMonths: z.number() }),
  name: z.string().default('Plano principal'),
});

function rejectionOf(run: () => unknown): HttpException {
  try {
    run();
  } catch (error) {
    if (error instanceof HttpException) return error;
    throw error;
  }
  throw new Error('O pipe deveria ter rejeitado a entrada');
}

describe('API-05 ZodValidationPipe', () => {
  it('returns the parsed value when the input satisfies the schema', () => {
    const pipe = new ZodValidationPipe(CreatePlanSchema);

    const value = pipe.transform({
      targetPortfolioSize: 30,
      settings: { trancheIntervalMonths: 2 },
    });

    expect(value).toEqual({
      targetPortfolioSize: 30,
      settings: { trancheIntervalMonths: 2 },
      name: 'Plano principal',
    });
  });

  it('rejects invalid input with 400 VALIDATION_ERROR and an errors list of {path, message}', () => {
    const pipe = new ZodValidationPipe(CreatePlanSchema);

    const rejection = rejectionOf(() =>
      pipe.transform({ targetPortfolioSize: 10, settings: { trancheIntervalMonths: 'dois' } }),
    );

    expect(rejection).toBeInstanceOf(ValidationProblem);
    expect(rejection.getStatus()).toBe(400);
    const body = ProblemDetailsSchema.parse(rejection.getResponse());
    expect(body).toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
    expect(body.errors?.map((error) => error.path)).toEqual([
      'targetPortfolioSize',
      'settings.trancheIntervalMonths',
    ]);
    expect(body.errors?.[0]?.message).toBe('Informe um tamanho de carteira entre 20 e 30.');
    expect(body.errors?.[1]?.message).not.toBe('');
  });

  it('writes the default messages in pt-BR', () => {
    const pipe = new ZodValidationPipe(CreatePlanSchema);

    const rejection = rejectionOf(() =>
      pipe.transform({ targetPortfolioSize: 25, settings: { trancheIntervalMonths: 'dois' } }),
    );

    const body = ProblemDetailsSchema.parse(rejection.getResponse());
    expect(body.errors?.[0]?.message).toMatch(/^Entrada inválida: esperava um número/);
  });
});
