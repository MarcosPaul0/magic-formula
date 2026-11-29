import type { Clock } from '@mf/shared-kernel';

import type { UploadPreviewRepository } from '../../../domain/repositories/upload-preview.repository.js';
import type { UploadFileStore } from '../../ports/upload-file-store.port.js';

/** UPL-12: apaga as prévias não confirmadas em 24 horas e devolve quantas apagou. */
export class PurgeExpiredPreviewsUseCase {
  constructor(
    private readonly previews: UploadPreviewRepository,
    private readonly uploadFiles: UploadFileStore,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<number> {
    const now = this.clock.now();
    const expired = (await this.previews.findAll()).filter((preview) => preview.isExpiredAt(now));
    for (const preview of expired) {
      await this.uploadFiles.delete(preview.id);
      await this.previews.delete(preview.id);
    }
    return expired.length;
  }
}
