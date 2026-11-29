import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

import { Decimal, err, LocalDate, ok, type Result } from '@mf/shared-kernel';

import type { FileParser, ParsedFile } from '../../../application/ports/file-parser.port.js';
import { FileLayoutChangedError } from '../../../domain/errors/file-layout-changed.error.js';
import { BenchmarkPoint } from '../../../domain/value-objects/benchmark-point.vo.js';

const DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const PERCENT_POINTS_PER_UNIT = Decimal.fromInteger(100);

function parseJson(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    // JSON ilegível é layout inválido; o chamador transforma em erro com o nome do arquivo.
    return undefined;
  }
}

function readTextField(item: unknown, field: 'data' | 'valor'): string | undefined {
  if (typeof item !== 'object' || item === null || !(field in item)) return undefined;
  const value: unknown = Reflect.get(item, field);
  return typeof value === 'string' ? value : undefined;
}

function toDate(raw: string | undefined, fileName: string): Result<LocalDate> {
  const [, day, month, year] = DATE.exec(raw ?? '') ?? [];
  const date = LocalDate.parse(`${year ?? ''}-${month ?? ''}-${day ?? ''}`);
  return date.ok ? date : err(FileLayoutChangedError.invalidField(fileName, 'data'));
}

/** BEN-02: a série 12 vem em % ao dia; `Percentage` e o banco guardam fração. */
function toDailyFraction(raw: string | undefined, fileName: string): Result<Decimal> {
  const percent = Decimal.fromString(raw ?? '');
  if (!percent.ok) return err(FileLayoutChangedError.invalidField(fileName, 'valor'));
  return percent.value.dividedBy(PERCENT_POINTS_PER_UNIT);
}

function toPoint(item: unknown, fileName: string): Result<BenchmarkPoint> {
  const date = toDate(readTextField(item, 'data'), fileName);
  if (!date.ok) return date;
  const value = toDailyFraction(readTextField(item, 'valor'), fileName);
  if (!value.ok) return value;
  return ok(BenchmarkPoint.of({ benchmark: 'CDI', date: date.value, value: value.value }));
}

/** RF-ING-05: lê o corpo salvo da série SGS 12. A resposta é pequena e não precisa de streaming. */
export class SgsCdiTranslator implements FileParser<BenchmarkPoint> {
  readonly parserVersion = 'sgs-cdi@1';

  async parse(filePath: string): Promise<Result<ParsedFile<BenchmarkPoint>>> {
    const fileName = basename(filePath);
    const items = parseJson(await readFile(filePath, 'utf8'));
    if (!Array.isArray(items)) {
      return err(FileLayoutChangedError.invalidField(fileName, 'corpo JSON'));
    }
    const points: BenchmarkPoint[] = [];
    for (const item of items) {
      const point = toPoint(item, fileName);
      if (!point.ok) return point;
      points.push(point.value);
    }
    return ok({ records: points, warningCount: 0 });
  }
}
