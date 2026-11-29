import { rm } from 'node:fs/promises';
import { join } from 'node:path';

import type { Result } from '@mf/shared-kernel';

import { FileStorage } from '../../../../shared/infrastructure/files/file-storage.js';
import type { UploadFileStore } from '../../application/ports/upload-file-store.port.js';

/**
 * Uma pasta por prévia: o arquivo mantém o nome original, que os parsers citam nas mensagens de
 * erro, e dois envios com o mesmo nome não se sobrescrevem.
 */
export class PreviewFileStore implements UploadFileStore {
  constructor(private readonly root: string) {}

  save(previewId: string, sourcePath: string, fileName: string): Promise<Result<string>> {
    return new FileStorage(this.directoryOf(previewId)).save(sourcePath, fileName);
  }

  async delete(previewId: string): Promise<void> {
    await rm(this.directoryOf(previewId), { recursive: true, force: true });
  }

  private directoryOf(previewId: string): string {
    return join(this.root, previewId);
  }
}
