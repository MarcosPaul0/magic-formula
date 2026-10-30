import { ok, type Result } from '@mf/shared-kernel';

import type { UploadFileStore } from '../../src/modules/market-data/application/ports/upload-file-store.port.js';

export class FakeUploadFileStore implements UploadFileStore {
  /** Arquivos guardados, por ID da prévia. */
  readonly files = new Map<string, string>();

  save(previewId: string, _sourcePath: string, fileName: string): Promise<Result<string>> {
    const path = `/previews/${previewId}/${fileName}`;
    this.files.set(previewId, path);
    return Promise.resolve(ok(path));
  }

  delete(previewId: string): Promise<void> {
    this.files.delete(previewId);
    return Promise.resolve();
  }
}
