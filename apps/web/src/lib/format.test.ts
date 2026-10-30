import { describe, expect, it } from 'vitest';

import { formatDate, formatDateTime, formatInteger } from './format';

describe('REG-02 format', () => {
  it('shows a business date as DD/MM/AAAA', () => {
    expect(formatDate('2026-10-27')).toBe('27/10/2026');
  });

  it('shows an instant in the São Paulo time zone', () => {
    expect(formatDateTime('2026-10-28T01:30:00.000Z')).toBe('27/10/2026, 22:30');
  });

  it('shows integers with the pt-BR separator', () => {
    expect(formatInteger(1234567)).toBe('1.234.567');
  });
});
