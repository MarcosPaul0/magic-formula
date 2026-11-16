import { describe, expect, it } from 'vitest';

import {
  formatDate,
  formatDateOfInstant,
  formatDateTime,
  formatInteger,
  formatIsoDate,
  formatMoney,
  formatPercent,
  formatQuantity,
} from './format';

describe('REG-02 format', () => {
  it('shows a business date as DD/MM/AAAA', () => {
    expect(formatDate('2026-10-27')).toBe('27/10/2026');
  });

  it('PLN-01 writes a local day as the value of a date input', () => {
    expect(formatIsoDate(new Date(2027, 0, 4, 23, 30))).toBe('2027-01-04');
  });

  it('shows an instant in the São Paulo time zone', () => {
    expect(formatDateTime('2026-10-28T01:30:00.000Z')).toBe('27/10/2026, 22:30');
  });

  it('WEB-13 shows the day of an instant in the São Paulo time zone', () => {
    expect(formatDateOfInstant('2026-10-28T01:30:00.000Z')).toBe('27/10/2026');
  });

  it('shows integers with the pt-BR separator', () => {
    expect(formatInteger(1234567)).toBe('1.234.567');
  });
});

describe('WEB-02 decimal format', () => {
  it('shows money in pt-BR, keeping every digit of the decimal string', () => {
    expect(formatMoney('12345678901234567.25').replace(/\s/g, ' ')).toBe(
      'R$ 12.345.678.901.234.567,25',
    );
  });

  it('shows a negative money value', () => {
    expect(formatMoney('-1000').replace(/\s/g, ' ')).toBe('-R$ 1.000,00');
  });

  it('shows a fraction as a percentage with two decimals', () => {
    expect(formatPercent('0.16666')).toBe('16,67%');
  });

  it('DET-02 shows a share count from a decimal string with the pt-BR separator', () => {
    expect(formatQuantity('4196317270')).toBe('4.196.317.270');
  });

  it('shows a value that is not a decimal as it came', () => {
    expect(formatMoney('sem valor')).toBe('sem valor');
  });
});
