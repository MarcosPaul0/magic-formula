import { afterEach, describe, expect, it } from 'vitest';

import { fixturePath } from '../../../../../../test/builders/fixtures.js';
import { removeTempFiles, writeTempFile } from '../../../../../../test/builders/temp-file.js';
import { SgsCdiTranslator } from './sgs-cdi.translator.js';

async function parseBody(body: string) {
  const path = await writeTempFile('sgs-12.json', body);
  return new SgsCdiTranslator().parse(path);
}

afterEach(removeTempFiles);

describe('BEN-02 SgsCdiTranslator', () => {
  it('holds each point of the real response as a daily decimal fraction', async () => {
    const result = await new SgsCdiTranslator().parse(fixturePath('bcb/sgs-12-2026-09.json'));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { records } = result.value;
    expect(records).toHaveLength(21);
    expect(records[0]?.benchmark).toBe('CDI');
    expect(records[0]?.date.toString()).toBe('2026-09-01');
    expect(records[0]?.value.toString()).toBe('0.0005166');
    expect(records[20]?.date.toString()).toBe('2026-09-30');
    expect(records[20]?.value.toString()).toBe('0.00050788');
  });

  it('accepts an empty series', async () => {
    const result = await parseBody('[]');

    expect(result.ok && result.value.records).toEqual([]);
  });

  it.each([
    ['campo corpo JSON', '<html>erro</html>'],
    ['campo corpo JSON', '{"erro":"x"}'],
    ['campo data', '[{"valor":"0.05"}]'],
    ['campo data', '[{"data":"2026-09-01","valor":"0.05"}]'],
    ['campo data', '[{"data":"31/02/2026","valor":"0.05"}]'],
    ['campo valor', '[{"data":"01/09/2026","valor":"0,05"}]'],
    ['campo valor', '[{"data":"01/09/2026"}]'],
    ['campo data', '["01/09/2026"]'],
  ])('REL-04 fails with %s invalid for %s', async (field, body) => {
    const result = await parseBody(body);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(`Layout do arquivo sgs-12.json mudou: ${field} inválido`);
  });
});
