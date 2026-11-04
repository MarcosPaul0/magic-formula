import type { ContentHasher } from '../../src/modules/screening/application/ports/content-hasher.port.js';

/** Fake determinístico: o "hash" é o próprio conteúdo, então conteúdos iguais dão hashes iguais. */
export class IdentityContentHasher implements ContentHasher {
  hash(content: string): string {
    return content;
  }
}
