import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

import type { FileHasher } from '../../application/ports/file-hasher.port.js';

/** Em streaming: um ZIP anual da CVM não cabe em memória com folga. */
export class Sha256FileHasher implements FileHasher {
  async sha256(filePath: string): Promise<string> {
    const hash = createHash('sha256');
    await pipeline(createReadStream(filePath), hash);
    return hash.digest('hex');
  }
}
