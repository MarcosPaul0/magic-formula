import { createWriteStream } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

import ExcelJS from 'exceljs';

import { DomainError, err, ok, type Result } from '@mf/shared-kernel';

import type { ZipArchive } from '../../../../../shared/infrastructure/files/zip-reader.js';
import type { FileParser, ParsedFile } from '../../../application/ports/file-parser.port.js';
import { FileLayoutChangedError } from '../../../domain/errors/file-layout-changed.error.js';
import { SectorClassification } from '../../../domain/value-objects/sector-classification.vo.js';
import { withZipArchive } from '../zip-archive.js';

const WORKBOOK_ENTRY = 'xl/workbook.xml';
const SPREADSHEET_ENTRY = /\.xlsx$/i;
const SPREADSHEET_LABEL = '<planilha>.xlsx';

const ECONOMIC_SECTOR_HEADERS: ReadonlySet<string> = new Set(['SETOR ECONÔMICO', 'SETOR']);
const SUBSECTOR_HEADER = 'SUBSETOR';
const SEGMENT_HEADER = 'SEGMENTO';
const TRADING_NAME_HEADER = 'NOME DE PREGÃO';
const ISSUER_CODE_HEADER = 'CÓDIGO';
const LISTING_SEGMENT_HEADER = 'SEGMENTO DE NEGOCIAÇÃO';

interface SheetColumns {
  readonly economicSector: number;
  readonly subsector: number;
  readonly segment: number;
  readonly tradingName: number;
  readonly issuerCode: number;
  readonly listingSegment: number;
}

const COLUMN_LABELS: readonly (readonly [keyof SheetColumns, string])[] = [
  ['economicSector', 'SETOR ECONÔMICO'],
  ['subsector', SUBSECTOR_HEADER],
  ['segment', SEGMENT_HEADER],
  ['tradingName', TRADING_NAME_HEADER],
  ['issuerCode', ISSUER_CODE_HEADER],
  ['listingSegment', LISTING_SEGMENT_HEADER],
];

interface Hierarchy {
  readonly economicSector: string;
  readonly subsector: string;
  readonly segment: string;
}

type SheetRow = readonly string[];

function readSheetRows(worksheet: ExcelJS.Worksheet): readonly SheetRow[] {
  const rows: SheetRow[] = [];
  worksheet.eachRow({ includeEmpty: false }, (row) => {
    const cells: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell, columnNumber) => {
      cells[columnNumber] = cell.text.trim();
    });
    rows.push(Array.from(cells, (cell) => cell || ''));
  });
  return rows;
}

function columnOf(rows: readonly SheetRow[], isHeader: (cell: string) => boolean): number {
  for (const row of rows) {
    const column = row.findIndex(isHeader);
    if (column >= 0) return column;
  }
  return -1;
}

/** O título ocupa duas linhas na planilha real: `SETOR` na primeira e `CÓDIGO` na segunda. */
function readColumns(rows: readonly SheetRow[], fileName: string): Result<SheetColumns> {
  const lastHeaderRow = rows.findIndex((row) => row.includes(ISSUER_CODE_HEADER));
  if (lastHeaderRow < 0) {
    return err(FileLayoutChangedError.missingColumn(fileName, ISSUER_CODE_HEADER));
  }
  const header = rows.slice(0, lastHeaderRow + 1);
  const exact = (label: string): number => columnOf(header, (cell) => cell === label);
  const columns: SheetColumns = {
    economicSector: columnOf(header, (cell) => ECONOMIC_SECTOR_HEADERS.has(cell)),
    subsector: exact(SUBSECTOR_HEADER),
    segment: exact(SEGMENT_HEADER),
    tradingName: exact(TRADING_NAME_HEADER),
    issuerCode: exact(ISSUER_CODE_HEADER),
    listingSegment: exact(LISTING_SEGMENT_HEADER),
  };
  const missing = COLUMN_LABELS.find(([key]) => columns[key] < 0);
  return missing ? err(FileLayoutChangedError.missingColumn(fileName, missing[1])) : ok(columns);
}

function isRepeatedHeader(row: SheetRow, columns: SheetColumns): boolean {
  const code = row[columns.issuerCode];
  const sector = row[columns.economicSector] ?? '';
  return code === ISSUER_CODE_HEADER || ECONOMIC_SECTOR_HEADERS.has(sector);
}

function inherit(row: SheetRow, columns: SheetColumns, previous: Hierarchy): Hierarchy {
  return {
    economicSector: row[columns.economicSector] || previous.economicSector,
    subsector: row[columns.subsector] || previous.subsector,
    segment: row[columns.segment] || previous.segment,
  };
}

function toClassification(
  row: SheetRow,
  columns: SheetColumns,
  hierarchy: Hierarchy,
  fileName: string,
): Result<SectorClassification> {
  const tradingName = row[columns.tradingName];
  if (!hierarchy.economicSector || !hierarchy.subsector || !hierarchy.segment) {
    return err(FileLayoutChangedError.invalidField(fileName, 'SETOR ECONÔMICO'));
  }
  if (!tradingName) return err(FileLayoutChangedError.invalidField(fileName, TRADING_NAME_HEADER));
  return ok(
    SectorClassification.of({
      issuerCode: row[columns.issuerCode] ?? '',
      ...hierarchy,
      tradingName,
      listingSegment: row[columns.listingSegment] || undefined,
    }),
  );
}

function classify(
  rows: readonly SheetRow[],
  columns: SheetColumns,
  fileName: string,
): Result<readonly SectorClassification[]> {
  const byIssuer = new Map<string, SectorClassification>();
  let hierarchy: Hierarchy = { economicSector: '', subsector: '', segment: '' };
  for (const row of rows) {
    if (isRepeatedHeader(row, columns)) continue;
    hierarchy = inherit(row, columns, hierarchy);
    if (!row[columns.issuerCode]) continue;
    const classification = toClassification(row, columns, hierarchy, fileName);
    if (!classification.ok) return classification;
    byIssuer.set(classification.value.issuerCode, classification.value);
  }
  // SET-05: gravar uma planilha sem emissores apagaria a classificação inteira (SET-04).
  if (byIssuer.size === 0) {
    return err(FileLayoutChangedError.invalidField(fileName, ISSUER_CODE_HEADER));
  }
  return ok([...byIssuer.values()]);
}

function discardAll(): Writable {
  return new Writable({
    write: (_chunk, _encoding, callback) => {
      callback();
    },
  });
}

/**
 * UPL-10: o exceljs descompacta tudo na memória; o `ZipReader` lê antes cada parte da planilha e
 * rejeita o arquivo que passar dos limites.
 */
async function checkSpreadsheetLimits(archive: ZipArchive): Promise<Result<void>> {
  for (const { name } of archive.entries()) {
    const entry = await archive.openEntry(name);
    if (!entry.ok) return entry;
    try {
      await pipeline(entry.value, discardAll());
    } catch (error) {
      if (error instanceof DomainError) return err(error);
      throw error;
    }
  }
  return ok(undefined);
}

/** `undefined` quando o exceljs não consegue ler a planilha, cujo conteúdo vem de fora. */
async function readFirstSheet(spreadsheetPath: string): Promise<readonly SheetRow[] | undefined> {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.readFile(spreadsheetPath);
  } catch {
    return undefined;
  }
  const [worksheet] = workbook.worksheets;
  return worksheet ? readSheetRows(worksheet) : [];
}

async function parseSpreadsheet(
  spreadsheetPath: string,
  fileName: string,
): Promise<Result<readonly SectorClassification[]>> {
  const limits = await withZipArchive(spreadsheetPath, checkSpreadsheetLimits);
  if (!limits.ok) return limits;
  const rows = await readFirstSheet(spreadsheetPath);
  if (!rows) return err(FileLayoutChangedError.invalidField(fileName, 'planilha'));
  const columns = readColumns(rows, fileName);
  return columns.ok ? classify(rows, columns.value, fileName) : columns;
}

async function parseNestedSpreadsheet(
  archive: ZipArchive,
  entryName: string,
  fileName: string,
): Promise<Result<readonly SectorClassification[]>> {
  const entry = await archive.openEntry(entryName);
  if (!entry.ok) return entry;
  const directory = await mkdtemp(join(tmpdir(), 'magic-formula-sector-'));
  try {
    const spreadsheetPath = join(directory, 'planilha.xlsx');
    await pipeline(entry.value, createWriteStream(spreadsheetPath));
    return await parseSpreadsheet(spreadsheetPath, fileName);
  } catch (error) {
    if (error instanceof DomainError) return err(error);
    throw error;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

/** RF-ING-07: lê o ZIP oficial, com a planilha dentro, ou a própria planilha XLSX. */
export class SectorClassificationParser implements FileParser<SectorClassification> {
  readonly parserVersion = 'sector-classification@1';

  async parse(filePath: string): Promise<Result<ParsedFile<SectorClassification>>> {
    const fileName = basename(filePath);
    const classifications = await withZipArchive(filePath, (archive) => {
      const names = archive.entries().map((entry) => entry.name);
      if (names.includes(WORKBOOK_ENTRY)) return parseSpreadsheet(filePath, fileName);
      const nested = names.find((name) => SPREADSHEET_ENTRY.test(name));
      if (nested !== undefined) return parseNestedSpreadsheet(archive, nested, fileName);
      return Promise.resolve(
        err(FileLayoutChangedError.missingColumn(fileName, SPREADSHEET_LABEL)),
      );
    });
    return classifications.ok
      ? ok({ records: classifications.value, warningCount: 0 })
      : classifications;
  }
}
