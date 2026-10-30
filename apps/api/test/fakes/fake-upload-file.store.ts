import type { UploadFileStore } from '../../src/modules/market-data/application/ports/upload-file-store.port.js';

export class FakeUploadFileStore implements UploadFileStore {
  readonly files = new Map<string, string>();

  delete(previewId: string): Promise<void> {
    this.files.delete(previewId);
    return Promise.resolve();
  }
}
