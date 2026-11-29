import { describe, expect, it } from 'vitest';

import { Decimal } from '@mf/shared-kernel';

import { CSV_CONTENT_TYPE, csvDate, csvDecimal, encodeCsv } from './csv-writer.js';

function decimal(value: string): Decimal {
  const parsed = Decimal.fromString(value);
  if (!parsed.ok) throw parsed.error;
  return parsed.value;
}

const decode = (bytes: Uint8Array) => new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);

describe('CsvWriter', () => {
  it('starts with the UTF-8 BOM, separates with ";" and ends every line with CRLF', () => {
    const text = decode(
      encodeCsv([
        ['Ação', 'Preço'],
        ['WEGE3', '46,16'],
      ]),
    );

    expect(text).toBe('﻿Ação;Preço\r\nWEGE3;46,16\r\n');
  });

  it('quotes a field with ";", a quote or a line break and doubles inner quotes', () => {
    const text = decode(encodeCsv([['a;b', 'diz "oi"', 'linha\nnova', 'simples']]));

    expect(text).toBe('﻿"a;b";"diz ""oi""";"linha\nnova";simples\r\n');
  });

  it('writes a decimal with comma and the given places', () => {
    expect(csvDecimal(decimal('1234.5'), 2)).toBe('1234,50');
    expect(csvDecimal(decimal('0.16666'), 4)).toBe('0,1667');
  });

  it('writes an AAAA-MM-DD date as DD/MM/AAAA', () => {
    expect(csvDate('2026-10-27')).toBe('27/10/2026');
  });

  it('declares UTF-8 CSV as content type', () => {
    expect(CSV_CONTENT_TYPE).toBe('text/csv; charset=utf-8');
  });
});
