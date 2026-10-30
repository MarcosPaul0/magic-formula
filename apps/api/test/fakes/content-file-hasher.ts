import type { FileHasher } from '../../src/modules/market-data/application/ports/file-hasher.port.js';

/** Fake sem disco: cada caminho é o próprio hash, a não ser que o teste defina outro. */
export class ContentFileHasher implements FileHasher {
  readonly hashes = new Map<string, string>();

  sha256(filePath: string): Promise<string> {
    return Promise.resolve(this.hashes.get(filePath) ?? `hash-of-${filePath}`);
  }
}
