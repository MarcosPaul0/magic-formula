import type { PipeTransform } from '@nestjs/common';
import { z } from 'zod';

import { ValidationProblem } from './validation-problem.js';

const ptBrMessages = z.locales.ptBR().localeError;

/** API-05 / backend-nestjs.md: valida a entrada com o schema de `@mf/contracts`. */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: z.ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value, { error: ptBrMessages });
    if (result.success) return result.data;
    throw new ValidationProblem(
      result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    );
  }
}
