import { createHash } from 'node:crypto';

import type { ContentHasher } from '../../application/ports/content-hasher.port.js';

/** RNF-PRE-02: SHA-256 do conteúdo canônico, em hexadecimal (64 caracteres). */
export class Sha256ContentHasher implements ContentHasher {
  hash(content: string): string {
    return createHash('sha256').update(content, 'utf8').digest('hex');
  }
}
