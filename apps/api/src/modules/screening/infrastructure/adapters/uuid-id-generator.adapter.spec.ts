import { describe, expect, it } from 'vitest';

import { UuidIdGenerator } from './uuid-id-generator.adapter.js';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('RF-RNK-03 UuidIdGenerator', () => {
  it('SNP-01 gives a new UUID v4 on each call', () => {
    const generator = new UuidIdGenerator();

    const first = generator.next();
    const second = generator.next();

    expect(first).toMatch(UUID_V4);
    expect(second).toMatch(UUID_V4);
    expect(first).not.toBe(second);
  });
});
