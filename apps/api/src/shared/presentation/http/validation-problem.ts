import { HttpException, HttpStatus } from '@nestjs/common';

import type { ValidationIssue } from '@mf/contracts';

import { buildProblemDetails } from './problem-details.js';

/** API-05: entrada que não passa no schema vira 400 `VALIDATION_ERROR` com a lista de campos. */
export class ValidationProblem extends HttpException {
  constructor(errors: readonly ValidationIssue[]) {
    super(
      buildProblemDetails({
        status: HttpStatus.BAD_REQUEST,
        code: 'VALIDATION_ERROR',
        detail: 'A requisição tem campos inválidos. Corrija os campos listados em "errors".',
        errors,
      }),
      HttpStatus.BAD_REQUEST,
    );
  }
}
