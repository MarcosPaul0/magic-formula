import { describe, expect, it } from 'vitest';

import { Sha256ContentHasher } from './sha256-content-hasher.adapter.js';

describe('RNF-PRE-02 Sha256ContentHasher', () => {
  const hasher = new Sha256ContentHasher();

  it('SNP-04 gives the same 64-hex SHA-256 digest for the same content', () => {
    const content = '{"asOf":"2026-10-30","companies":[]}';

    const first = hasher.hash(content);
    const second = hasher.hash(content);

    expect(first).toBe(second);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
  });

  it('SNP-04 digests the content with SHA-256 as UTF-8', () => {
    const digest = hasher.hash('abc');

    expect(digest).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('SNP-04 gives a different digest when the content changes', () => {
    const first = hasher.hash('{"asOf":"2026-10-30"}');
    const second = hasher.hash('{"asOf":"2026-10-29"}');

    expect(first).not.toBe(second);
  });
});
