import { err, ok, type Result } from '@mf/shared-kernel';

import { PreviewNotFoundError } from '../../../domain/errors/preview-not-found.error.js';
import type { UploadPreviewRepository } from '../../../domain/repositories/upload-preview.repository.js';
import type { UploadFileStore } from '../../ports/upload-file-store.port.js';

/** UPL-05. */
export class DiscardUploadUseCase {
  constructor(
    private readonly previews: UploadPreviewRepository,
    private readonly uploadFiles: UploadFileStore,
  ) {}

  async execute(previewId: string): Promise<Result<void>> {
    const preview = await this.previews.findById(previewId);
    if (!preview) return err(new PreviewNotFoundError(previewId));
    await this.uploadFiles.delete(previewId);
    await this.previews.delete(previewId);
    return ok(undefined);
  }
}
