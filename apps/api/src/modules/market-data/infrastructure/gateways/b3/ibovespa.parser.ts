import { createReadStream } from 'node:fs';
import { basename } from 'node:path';

import { Decimal, DomainError, err, LocalDate, ok, type Result } from '@mf/shared-kernel';

import { Latin1LineReader } from '../../../../../shared/infrastructure/files/latin1-line-reader.js';
import type { FileParser, ParsedFile } from '../../../application/ports/file-parser.port.js';
import { FileLayoutChangedError } from '../../../domain/errors/file-layout-changed.error.js';
import { NonexistentDateInFileError } from '../../../domain/errors/nonexistent-date-in-file.error.js';
import { BenchmarkPoint } from '../../../domain/value-objects/benchmark-point.vo.js';

const CELL_SEPARATOR = ';';
const TITLE = /^IBOV - (\d{4});*$/;
const DAY = /^\d{1,2}$/;
const LAST_DAY_OF_ANY_MONTH = 31;
const PT_BR_NUMBER = /^\d{1,3}(?:\.\d{3})*,\d{2}$/;
const DAY_COLUMN = 'Dia';
const MONTH_COLUMNS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;

/** BEN-05: `MÍNIMO` (duas vezes, peculiaridade da B3), linhas vazias e dias fora de 1 a 31. */
function toDayOfMonth(firstCell: string): number | undefined {
  if (!DAY.test(firstCell)) return undefined;
  const day = Number(firstCell);
  return day >= 1 && day <= LAST_DAY_OF_ANY_MONTH ? day : undefined;
}

function toYear(title: string | undefined, fileName: string): Result<number> {
  const year = TITLE.exec(title ?? '')?.[1];
  return year === undefined
    ? err(FileLayoutChangedError.invalidField(fileName, 'título IBOV - <ANO>'))
    : ok(Number(year));
}

function findMissingColumn(header: string | undefined): string | undefined {
  const cells = (header ?? '').split(CELL_SEPARATOR);
  return [DAY_COLUMN, ...MONTH_COLUMNS].find((column, index) => cells[index] !== column);
}

function toClose(cell: string, fileName: string): Result<Decimal> {
  const close = PT_BR_NUMBER.test(cell)
    ? Decimal.fromString(cell.replaceAll('.', '').replace(',', '.'))
    : undefined;
  return close?.ok ? close : err(FileLayoutChangedError.invalidField(fileName, 'fechamento'));
}

function readDayRow(
  cells: readonly string[],
  day: number,
  context: { readonly year: number; readonly fileName: string },
): Result<readonly BenchmarkPoint[]> {
  const points: BenchmarkPoint[] = [];
  for (const [monthIndex] of MONTH_COLUMNS.entries()) {
    const cell = cells[monthIndex + 1]?.trim() ?? '';
    if (cell === '') continue;
    const month = monthIndex + 1;
    const date = LocalDate.of(context.year, month, day);
    if (!date.ok) return err(new NonexistentDateInFileError(context.fileName, day, month));
    const close = toClose(cell, context.fileName);
    if (!close.ok) return close;
    points.push(BenchmarkPoint.of({ benchmark: 'IBOVESPA', date: date.value, value: close.value }));
  }
  return ok(points);
}

async function readPoints(
  filePath: string,
  fileName: string,
): Promise<Result<readonly BenchmarkPoint[]>> {
  const lines = new Latin1LineReader().lines(createReadStream(filePath));
  const year = toYear((await lines.next()).value ?? undefined, fileName);
  if (!year.ok) return year;
  const missing = findMissingColumn((await lines.next()).value ?? undefined);
  if (missing !== undefined) return err(FileLayoutChangedError.missingColumn(fileName, missing));

  const points: BenchmarkPoint[] = [];
  for await (const line of lines) {
    const cells = line.split(CELL_SEPARATOR);
    const day = toDayOfMonth(cells[0]?.trim() ?? '');
    if (day === undefined) continue;
    const row = readDayRow(cells, day, { year: year.value, fileName });
    if (!row.ok) return row;
    points.push(...row.value);
  }
  return ok(points);
}

/** RF-ING-06: lê a matriz dia × mês do CSV anual da B3. O ano vem da primeira linha. */
export class IbovespaParser implements FileParser<BenchmarkPoint> {
  readonly parserVersion = 'ibovespa@1';

  async parse(filePath: string): Promise<Result<ParsedFile<BenchmarkPoint>>> {
    try {
      const points = await readPoints(filePath, basename(filePath));
      return points.ok ? ok({ records: points.value, warningCount: 0 }) : points;
    } catch (error) {
      if (error instanceof DomainError) return err(error);
      throw error;
    }
  }
}
