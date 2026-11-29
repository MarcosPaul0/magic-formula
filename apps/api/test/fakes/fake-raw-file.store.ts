import { ok, type Result } from '@mf/shared-kernel';

import type { RawFileStore } from '../../src/modules/market-data/application/ports/raw-file-store.port.js';

export class FakeRawFileStore implements RawFileStore {
  readonly saved: { readonly sourcePath: string; readonly fileName: string }[] = [];

  save(sourcePath: string, fileName: string): Promise<Result<string>> {
    this.saved.push({ sourcePath, fileName });
    return Promise.resolve(ok(`/raw/${fileName}`));
  }
}
