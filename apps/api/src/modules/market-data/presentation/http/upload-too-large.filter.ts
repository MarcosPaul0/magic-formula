import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  PayloadTooLargeException,
} from '@nestjs/common';
import type { Response } from 'express';

import {
  buildProblemDetails,
  PROBLEM_CONTENT_TYPE,
} from '../../../../shared/presentation/http/problem-details.js';

/** UPL-08 (RNF-SEG-03). */
export const UPLOAD_MAX_BYTES = 600 * 1024 * 1024;

/** O multer lança em inglês; a tela mostra o `detail` para o usuário. */
@Catch(PayloadTooLargeException)
export class UploadTooLargeFilter implements ExceptionFilter {
  catch(_exception: PayloadTooLargeException, host: ArgumentsHost): void {
    const problem = buildProblemDetails({
      status: 413,
      code: 'MARKET_DATA_UPLOAD_TOO_LARGE',
      detail:
        'O arquivo passa do limite de 600 MB. Confira se é o arquivo oficial e envie de novo.',
    });
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(problem.status)
      .setHeader('Content-Type', PROBLEM_CONTENT_TYPE)
      .json(problem);
  }
}
