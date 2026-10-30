import { describe, expect, it } from 'vitest';

import { Cnpj } from './cnpj.js';

describe('FCA-05 Cnpj', () => {
  it('accepts the masked CNPJ of WEG and exposes its 14 digits', () => {
    const result = Cnpj.create('84.429.695/0001-11');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.value).toBe('84429695000111');
  });

  it('accepts the same CNPJ without the mask and compares by value', () => {
    const masked = Cnpj.create('84.429.695/0001-11');
    const digits = Cnpj.create('84429695000111');

    expect(masked.ok && digits.ok && masked.value.equals(digits.value)).toBe(true);
  });

  it('formats back to the official mask', () => {
    const result = Cnpj.create('84429695000111');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.toFormatted()).toBe('84.429.695/0001-11');
  });

  it('accepts the real CNPJ of Banco do Brasil, whose root is all zeros', () => {
    expect(Cnpj.create('00.000.000/0001-91').ok).toBe(true);
  });

  it('accepts a check digit that the remainder rule turns into zero', () => {
    expect(Cnpj.create('08.773.135/0001-00').ok).toBe(true);
  });

  it('accepts the official alphanumeric example of the Receita Federal', () => {
    const result = Cnpj.create('12.ABC.345/01DE-35');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.value).toBe('12ABC34501DE35');
    expect(result.value.toFormatted()).toBe('12.ABC.345/01DE-35');
  });

  it('accepts the alphanumeric CNPJ without the mask', () => {
    expect(Cnpj.create('12ABC34501DE35').ok).toBe(true);
  });

  it.each([
    ['wrong first check digit of an alphanumeric CNPJ', '12.ABC.345/01DE-45'],
    ['wrong second check digit of an alphanumeric CNPJ', '12.ABC.345/01DE-36'],
    ['lowercase letters', '12.abc.345/01de-35'],
    ['letters in the check digits', '12.ABC.345/01DE-3A'],
    ['wrong first check digit', '84.429.695/0001-21'],
    ['wrong second check digit', '84.429.695/0001-12'],
    ['too few digits', '84.429.695/0001-1'],
    ['too many digits', '844296950001110'],
    ['partial mask', '84429695/0001-11'],
    ['letters', '84.429.695/0001-AB'],
    ['surrounding spaces', ' 84.429.695/0001-11'],
    ['repeated digits, whose check digits are valid', '11.111.111/1111-11'],
    ['empty', ''],
  ])('returns CNPJ_INVALID for %s', (_case, input) => {
    const result = Cnpj.create(input);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('CNPJ_INVALID');
    expect(result.error.message).toContain(`"${input}"`);
  });
});
