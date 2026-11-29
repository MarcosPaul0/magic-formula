import { afterEach, describe, expect, it } from 'vitest';

import { fixturePath } from '../../../../../../test/builders/fixtures.js';
import { removeTempFiles, writeTempFile } from '../../../../../../test/builders/temp-file.js';
import type { BenchmarkPoint } from '../../../domain/value-objects/benchmark-point.vo.js';
import { IbovespaParser } from './ibovespa.parser.js';

const FILE = 'ibov2025.csv';
const HEADER = 'Dia;Jan;Fev;Mar;Abr;Mai;Jun;Jul;Ago;Set;Out;Nov;Dez';

async function parseFixture(): Promise<readonly BenchmarkPoint[]> {
  const result = await new IbovespaParser().parse(fixturePath('b3/ibov2025.csv'));
  if (!result.ok) throw result.error;
  return result.value.records;
}

async function parseLines(lines: readonly string[]) {
  const content = Buffer.from(lines.join('\r\n'), 'latin1');
  return new IbovespaParser().parse(await writeTempFile(FILE, content));
}

function dayRow(day: string, month: number, value: string): string {
  const cells = Array.from({ length: 12 }, (_, index) => (index + 1 === month ? value : ''));
  return [day, ...cells].join(';');
}

function closeOn(points: readonly BenchmarkPoint[], iso: string): string | undefined {
  return points.find((point) => point.date.toString() === iso)?.value.toString();
}

afterEach(removeTempFiles);

describe('BEN-04 IbovespaParser', () => {
  it('reads exactly 250 closes, one per session of 2025', async () => {
    const points = await parseFixture();

    expect(points).toHaveLength(250);
    expect(new Set(points.map((point) => point.date.toString())).size).toBe(250);
    expect(points.every((point) => point.benchmark === 'IBOVESPA')).toBe(true);
    expect(points.every((point) => point.date.year === 2025)).toBe(true);
  });

  it('reads the April 1st cell 131.147,29 as 131147.29', async () => {
    const points = await parseFixture();

    expect(closeOn(points, '2025-04-01')).toBe('131147.29');
    expect(closeOn(points, '2025-12-30')).toBe('161125.37');
  });

  it('takes the year from the title line', async () => {
    const result = await parseLines(['IBOV - 2024', HEADER, '', dayRow('29', 2, '1.000,00')]);

    expect(result.ok && result.value.records[0]?.date.toString()).toBe('2024-02-29');
  });
});

describe('BEN-05 IbovespaParser', () => {
  it('ignores the two MÍNIMO lines of the real file, whose cells hold the same kind of number', async () => {
    const points = await parseFixture();

    expect(new Set(points.map((point) => point.date.toString())).size).toBe(points.length);
    expect(points).toHaveLength(250);
  });

  it.each(['MÍNIMO', 'MÁXIMO', '0', '32', '1a', ''])(
    'ignores a line whose first cell is "%s"',
    async (firstCell) => {
      const result = await parseLines(['IBOV - 2025', HEADER, dayRow(firstCell, 1, '1.000,00')]);

      expect(result.ok && result.value.records).toEqual([]);
    },
  );

  it('accepts a day with one or two digits', async () => {
    const result = await parseLines([
      'IBOV - 2025',
      HEADER,
      dayRow('1', 1, '1.000,00'),
      dayRow('02', 1, '2.000,00'),
      dayRow('31', 1, '3.000,00'),
    ]);

    expect(result.ok && result.value.records.map((point) => point.date.toString())).toEqual([
      '2025-01-01',
      '2025-01-02',
      '2025-01-31',
    ]);
  });
});

describe('BEN-06 IbovespaParser', () => {
  it.each([
    ['31', 4, '31/04'],
    ['29', 2, '29/02'],
  ])('rejects a value on day %s of month %i and names %s', async (day, month, label) => {
    const result = await parseLines(['IBOV - 2025', HEADER, dayRow(day, month, '1.000,00')]);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_NONEXISTENT_DATE');
    expect(result.error.message).toContain(label);
  });

  it('accepts an empty cell on a date that does not exist', async () => {
    const result = await parseLines(['IBOV - 2025', HEADER, dayRow('31', 3, '1.000,00')]);

    expect(result.ok && result.value.records).toHaveLength(1);
  });
});

describe('REL-04 IbovespaParser', () => {
  it.each([
    ['a missing title', ['Dia;Jan']],
    ['a garbled title', ['IBOV 2025', HEADER]],
    ['an empty file', []],
  ])('fails on %s', async (_case, lines) => {
    const result = await parseLines(lines);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      `Layout do arquivo ${FILE} mudou: campo título IBOV - <ANO> inválido`,
    );
  });

  it('fails naming the month missing from the header', async () => {
    const result = await parseLines(['IBOV - 2025', HEADER.replace('Abr', 'Xxx')]);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(`Layout do arquivo ${FILE} mudou: coluna Abr ausente`);
  });

  it('fails without a header line', async () => {
    const result = await parseLines(['IBOV - 2025']);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(`Layout do arquivo ${FILE} mudou: coluna Dia ausente`);
  });

  it.each(['abc', '131147,29', '131.147', '1,5'])('fails on the close "%s"', async (cell) => {
    const result = await parseLines(['IBOV - 2025', HEADER, dayRow('1', 1, cell)]);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(`Layout do arquivo ${FILE} mudou: campo fechamento inválido`);
  });
});
