import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { type ProblemDetails, ProblemDetailsSchema } from '@mf/contracts';

import { buildProblemDetails, PROBLEM_CONTENT_TYPE } from './problem-details.js';

export interface ErrorLogger {
  error(message: string, stack?: string): void;
}

const INTERNAL_ERROR_DETAIL =
  'Erro interno inesperado. Tente novamente; se persistir, consulte os logs.';

/** API-03/API-04: toda falha HTTP sai como `application/problem+json` (RFC 9457). */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  constructor(private readonly logger: ErrorLogger = new Logger(ProblemDetailsFilter.name)) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const problem = this.toProblem(exception, http.getRequest<Request>());
    http
      .getResponse<Response>()
      .status(problem.status)
      .setHeader('Content-Type', PROBLEM_CONTENT_TYPE)
      .json(problem);
  }

  private toProblem(exception: unknown, request: Request): ProblemDetails {
    if (!(exception instanceof HttpException)) return this.internalError(exception, request);
    const body = ProblemDetailsSchema.safeParse(exception.getResponse());
    if (body.success) return body.data;
    return fromHttpException(exception, request);
  }

  private internalError(exception: unknown, request: Request): ProblemDetails {
    const stack = exception instanceof Error ? exception.stack : String(exception);
    this.logger.error(`Erro não tratado em ${request.method} ${request.url}`, stack);
    return buildProblemDetails({
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      detail: INTERNAL_ERROR_DETAIL,
    });
  }
}

function fromHttpException(exception: HttpException, request: Request): ProblemDetails {
  const status = exception.getStatus();
  if (status === HttpStatus.NOT_FOUND.valueOf()) {
    return buildProblemDetails({
      status,
      code: 'NOT_FOUND',
      detail: `Recurso não encontrado: ${request.method} ${request.url}. Confira o endereço.`,
    });
  }
  return buildProblemDetails({
    status,
    code: HttpStatus[status] ?? 'HTTP_ERROR',
    detail: exception.message,
  });
}
