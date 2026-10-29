import { HttpException, HttpStatus } from '@nestjs/common';

import type { Result } from '@mf/shared-kernel';

import { buildProblemDetails } from './problem-details.js';

/** patterns.md: o `code` do `DomainError` decide o status (not found, conflito ou regra violada). */
function statusOf(code: string): HttpStatus {
  if (code.endsWith('_NOT_FOUND')) return HttpStatus.NOT_FOUND;
  if (code.endsWith('_CONFLICT')) return HttpStatus.CONFLICT;
  return HttpStatus.UNPROCESSABLE_ENTITY;
}

/** API-06: `Ok` devolve o valor; `Err` lança HttpException com corpo Problem Details. */
export function resultToHttp<T>(result: Result<T>): T {
  if (result.ok) return result.value;
  const status = statusOf(result.error.code);
  const problem = buildProblemDetails({
    status,
    code: result.error.code,
    detail: result.error.message,
  });
  throw new HttpException(problem, status);
}
