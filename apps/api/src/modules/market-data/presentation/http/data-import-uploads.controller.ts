import { rm } from 'node:fs/promises';

import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import {
  type ConfirmUploadsRequest,
  ConfirmUploadsRequestSchema,
  type ImportRunStartedResponse,
  type UploadPreviewResponse,
} from '@mf/contracts';

import { resultToHttp } from '../../../../shared/presentation/http/result-to-http.js';
import { ValidationProblem } from '../../../../shared/presentation/http/validation-problem.js';
import { ZodValidationPipe } from '../../../../shared/presentation/http/zod-validation.pipe.js';
import { DiscardUploadUseCase } from '../../application/use-cases/discard-upload/discard-upload.use-case.js';
import { LaunchImportRunUseCase } from '../../application/use-cases/launch-import-run/launch-import-run.use-case.js';
import { PreviewUploadUseCase } from '../../application/use-cases/preview-upload/preview-upload.use-case.js';
import { toUploadPreviewResponse } from './presenters/upload-preview.presenter.js';
import { UploadTooLargeFilter } from './upload-too-large.filter.js';

interface UploadedDiskFile {
  readonly path: string;
  readonly originalname: string;
}

/** Workaround: o multer entrega como Latin-1 os bytes UTF-8 que o navegador manda no nome. */
function decodeOriginalName(name: string): string {
  return Buffer.from(name, 'latin1').toString('utf8');
}

/** RF-ING-07: prévia sem gravar dado de negócio, remoção e confirmação. */
@Controller('data-imports/uploads')
export class DataImportUploadsController {
  constructor(
    private readonly previewUpload: PreviewUploadUseCase,
    private readonly discardUpload: DiscardUploadUseCase,
    private readonly launchImportRun: LaunchImportRunUseCase,
  ) {}

  /** UPL-03, UPL-06, UPL-07 e UPL-08. */
  @Post()
  @UseFilters(UploadTooLargeFilter)
  @UseInterceptors(FileInterceptor('file'))
  async upload(@UploadedFile() file: UploadedDiskFile | undefined): Promise<UploadPreviewResponse> {
    if (!file) throw new ValidationProblem([{ path: 'file', message: 'Envie um arquivo.' }]);
    try {
      const preview = await this.previewUpload.execute({
        filePath: file.path,
        originalName: decodeOriginalName(file.originalname),
      });
      return toUploadPreviewResponse(resultToHttp(preview));
    } finally {
      // O caso de uso move o arquivo aceito; recusado antes disso, ele ficaria na pasta do multer.
      await rm(file.path, { force: true });
    }
  }

  /** UPL-05. */
  @Delete(':previewId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('previewId') previewId: string): Promise<void> {
    resultToHttp(await this.discardUpload.execute(previewId));
  }

  /** UPL-04 e UPL-13. */
  @Post('confirmations')
  @HttpCode(HttpStatus.ACCEPTED)
  async confirm(
    @Body(new ZodValidationPipe(ConfirmUploadsRequestSchema)) body: ConfirmUploadsRequest,
  ): Promise<ImportRunStartedResponse> {
    return resultToHttp(
      await this.launchImportRun.execute({
        kind: 'upload-confirmation',
        previewIds: body.previewIds,
      }),
    );
  }
}
