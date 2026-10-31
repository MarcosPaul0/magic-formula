import { pipeline, type Readable } from 'node:stream';

import { CsvError, parse } from 'csv-parse';
import iconv from 'iconv-lite';

import { DomainError, err, ok, type Result } from '@mf/shared-kernel';

import { FileLayoutChangedError } from '../../../domain/errors/file-layout-changed.error.js';

const COLUMN_SEPARATOR = ';';

/** Lê uma coluna da linha atual; célula ausente vira texto vazio. */
export type CsvRow = (column: string) => string;

export interface CsvSource {
  readonly stream: Readable;
  readonly fileName: string;
  readonly requiredColumns: readonly string[];
}

function toLayoutResult(error: unknown, fileName: string): Result<void> {
  if (error instanceof DomainError) return err(error);
  if (error instanceof CsvError) return err(FileLayoutChangedError.invalidField(fileName, 'CSV'));
  throw error;
}

function missingColumnOf(
  header: readonly string[],
  requiredColumns: readonly string[],
): string | undefined {
  return requiredColumns.find((column) => !header.includes(column));
}

function rowReader(columns: ReadonlyMap<string, number>, cells: readonly string[]): CsvRow {
  return (column) => {
    const index = columns.get(column);
    return index === undefined ? '' : (cells[index] ?? '');
  };
}

/**
 * REL-04, REL-06 e REL-07: valida o cabeçalho e entrega linha a linha, sem guardar o arquivo.
 * `onRow` devolvendo `Err` para a leitura. Falhas do ZIP e do CSV também voltam como `Err`.
 */
export async function forEachCsvRow(
  source: CsvSource,
  onRow: (row: CsvRow) => Result<void>,
): Promise<Result<void>> {
  // Workaround: o layout da CVM não prevê aspas; uma `"` num nome é texto e não abre campo.
  const parser = parse({
    delimiter: COLUMN_SEPARATOR,
    quote: false,
    trim: true,
    relax_column_count: true,
    skip_empty_lines: true,
  });
  pipeline(source.stream, iconv.decodeStream('latin1'), parser, () => {
    // O erro chega ao `for await` abaixo, porque o pipeline destrói o parser com ele.
  });

  let columns: ReadonlyMap<string, number> | undefined;
  const rows: AsyncIterable<readonly string[]> = parser;
  try {
    for await (const cells of rows) {
      if (!columns) {
        const missing = missingColumnOf(cells, source.requiredColumns);
        if (missing !== undefined) {
          return err(FileLayoutChangedError.missingColumn(source.fileName, missing));
        }
        columns = new Map(cells.map((column, index) => [column, index]));
        continue;
      }
      const result = onRow(rowReader(columns, cells));
      if (!result.ok) return result;
    }
  } catch (error) {
    return toLayoutResult(error, source.fileName);
  }
  const firstRequired = source.requiredColumns[0];
  if (!columns && firstRequired !== undefined) {
    return err(FileLayoutChangedError.missingColumn(source.fileName, firstRequired));
  }
  return ok(undefined);
}
