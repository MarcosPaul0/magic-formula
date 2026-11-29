import { describe, expect, it } from 'vitest';

import { UploadFileName } from './upload-file-name.vo.js';

describe('UPL-14 UploadFileName', () => {
  it('accepts a name of exactly 255 bytes', () => {
    const name = `${'a'.repeat(251)}.csv`;

    const result = UploadFileName.create(name);

    expect(result.ok && result.value.value).toBe(name);
  });

  it.each([
    ['ASCII characters', `${'a'.repeat(252)}.csv`],
    ['accented characters whose bytes pass the limit', `${'ã'.repeat(130)}.csv`],
  ])('rejects a name over the limit in %s', (_case, name) => {
    const result = UploadFileName.create(name);

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'MARKET_DATA_INVALID_FILE_NAME' },
    });
  });

  it.each([[''], ['   '], ['.'], ['..'], ['pasta/'], ['a/..'], ['a\\.'], ['a\u0000b.csv']])(
    'rejects %j, which has no usable base name',
    (name) => {
      const result = UploadFileName.create(name);

      expect(result).toMatchObject({
        ok: false,
        error: { code: 'MARKET_DATA_INVALID_FILE_NAME' },
      });
    },
  );

  it.each([
    ['../../evil.csv', 'evil.csv'],
    ['..\\..\\evil.csv', 'evil.csv'],
    ['pasta/COTAHIST_D27102026.ZIP', 'COTAHIST_D27102026.ZIP'],
    ['Relatório.xlsx', 'Relatório.xlsx'],
  ])('keeps only the base name of %s', (name, expected) => {
    const result = UploadFileName.create(name);

    expect(result.ok && result.value.value).toBe(expected);
  });
});
