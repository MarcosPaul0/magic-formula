import { basename } from 'node:path';

import { Cnpj, err, ok, type Result } from '@mf/shared-kernel';

import type { ZipArchive } from '../../../../../shared/infrastructure/files/zip-reader.js';
import type { FileParser, ParsedFile } from '../../../application/ports/file-parser.port.js';
import { FileLayoutChangedError } from '../../../domain/errors/file-layout-changed.error.js';
import { StatementNotInIndexError } from '../../../domain/errors/statement-not-in-index.error.js';
import {
  FinancialStatement,
  type FinancialStatementProps,
  type StatementType,
} from '../../../domain/model/financial-statement.aggregate.js';
import type { ShareCount } from '../../../domain/value-objects/share-count.vo.js';
import type { StatementLine } from '../../../domain/value-objects/statement-line.vo.js';
import { withZipArchive } from '../zip-archive.js';
import { type CsvRow, forEachCsvRow } from './cvm-csv.reader.js';
import {
  type LineContext,
  readDate,
  readScaleFactor,
  translateLine,
  translateShareCount,
} from './cvm-statement.translator.js';

const INDEX_ENTRY = /^(itr|dfp)_cia_aberta_(\d{4})\.csv$/;
const INDEX_ENTRY_LABEL = '<itr|dfp>_cia_aberta_<ANO>.csv';
const VERSION_PATTERN = /^[1-9]\d*$/;

const STATEMENT_TYPE_BY_PREFIX: Readonly<Record<string, StatementType>> = {
  itr: 'QUARTERLY',
  dfp: 'ANNUAL',
};

const INDEX_COLUMNS = ['CNPJ_CIA', 'DT_REFER', 'VERSAO', 'CD_CVM', 'DT_RECEB', 'LINK_DOC'] as const;
const DOCUMENT_COLUMNS = ['CNPJ_CIA', 'DT_REFER', 'VERSAO'] as const;
const LINE_COLUMNS = [
  ...DOCUMENT_COLUMNS,
  'MOEDA',
  'ESCALA_MOEDA',
  'ORDEM_EXERC',
  'DT_FIM_EXERC',
  'CD_CONTA',
  'DS_CONTA',
  'VL_CONTA',
] as const;
const SHARE_COUNT_COLUMNS = [
  ...DOCUMENT_COLUMNS,
  'QT_ACAO_ORDIN_CAP_INTEGR',
  'QT_ACAO_PREF_CAP_INTEGR',
  'QT_ACAO_ORDIN_TESOURO',
  'QT_ACAO_PREF_TESOURO',
] as const;

const LINE_ENTRIES = [
  { statement: 'DRE', requiredExtra: ['DT_INI_EXERC'], kind: 'INCOME' },
  { statement: 'BPA', requiredExtra: [], kind: 'BALANCE_SHEET' },
  { statement: 'BPP', requiredExtra: [], kind: 'BALANCE_SHEET' },
] as const;
const SCOPES = [
  { suffix: 'con', scope: 'CONSOLIDATED' },
  { suffix: 'ind', scope: 'INDIVIDUAL' },
] as const;

type DocumentHeader = Omit<FinancialStatementProps, 'lines' | 'shareCount' | 'type'>;

interface DocumentDraft {
  readonly header: DocumentHeader;
  /** Por chave da linha: o mesmo documento nunca grava duas linhas iguais. */
  readonly lines: Map<string, StatementLine>;
  shareCount: ShareCount | undefined;
}

type DocumentIndex = ReadonlyMap<string, DocumentDraft>;

interface LineSource {
  readonly entryName: string;
  readonly context: LineContext;
  readonly requiredColumns: readonly string[];
}

interface StatementEntries {
  readonly indexEntry: string;
  readonly lineSources: readonly LineSource[];
  readonly shareCountEntry: string;
  readonly type: StatementType;
}

function lineSourcesOf(prefix: string, year: string): readonly LineSource[] {
  return LINE_ENTRIES.flatMap(({ statement, requiredExtra, kind }) =>
    SCOPES.map(({ suffix, scope }) => {
      const entryName = `${prefix}_cia_aberta_${statement}_${suffix}_${year}.csv`;
      const context: LineContext = { fileName: entryName, scope, kind };
      return { entryName, context, requiredColumns: [...LINE_COLUMNS, ...requiredExtra] };
    }),
  );
}

/** O tipo vem dos arquivos internos: um upload renomeado continua sendo reconhecido. */
function locateEntries(archive: ZipArchive, fileName: string): Result<StatementEntries> {
  const names = archive.entries().map((entry) => entry.name);
  const indexEntry = names.find((name) => INDEX_ENTRY.test(name));
  const [, prefix = '', year = ''] = INDEX_ENTRY.exec(indexEntry ?? '') ?? [];
  const type = STATEMENT_TYPE_BY_PREFIX[prefix];
  if (indexEntry === undefined || !type) {
    return err(FileLayoutChangedError.missingColumn(fileName, INDEX_ENTRY_LABEL));
  }
  const lineSources = lineSourcesOf(prefix, year);
  const shareCountEntry = `${prefix}_cia_aberta_composicao_capital_${year}.csv`;
  const missing = [...lineSources.map((source) => source.entryName), shareCountEntry].find(
    (name) => !names.includes(name),
  );
  if (missing !== undefined) return err(FileLayoutChangedError.missingColumn(fileName, missing));
  return ok({ indexEntry, lineSources, shareCountEntry, type });
}

function documentKeyOf(row: CsvRow): string {
  return [row('CNPJ_CIA'), row('DT_REFER'), row('VERSAO')].join('|');
}

function lineKeyOf(line: StatementLine): string {
  return [
    line.scope,
    line.accountCode,
    line.periodOrder,
    line.periodStart.toString(),
    line.periodEnd.toString(),
  ].join('|');
}

function readIndexRow(row: CsvRow, fileName: string): Result<DocumentHeader> {
  const cnpj = Cnpj.create(row('CNPJ_CIA'));
  if (!cnpj.ok) return cnpj;
  const referenceDate = readDate(row, 'DT_REFER', fileName);
  if (!referenceDate.ok) return referenceDate;
  const receivedAt = readDate(row, 'DT_RECEB', fileName);
  if (!receivedAt.ok) return receivedAt;
  const version = row('VERSAO');
  if (!VERSION_PATTERN.test(version)) {
    return err(FileLayoutChangedError.invalidField(fileName, 'VERSAO'));
  }
  return ok({
    cnpj: cnpj.value,
    referenceDate: referenceDate.value,
    version: Number(version),
    receivedAt: receivedAt.value,
    link: row('LINK_DOC'),
    cvmCode: row('CD_CVM'),
  });
}

function findDocument(row: CsvRow, index: DocumentIndex, fileName: string): Result<DocumentDraft> {
  const key = documentKeyOf(row);
  const document = index.get(key);
  return document ? ok(document) : err(new StatementNotInIndexError(fileName, key));
}

async function readIndex(archive: ZipArchive, entryName: string): Promise<Result<DocumentIndex>> {
  const entry = await archive.openEntry(entryName);
  if (!entry.ok) return entry;
  const index = new Map<string, DocumentDraft>();
  const result = await forEachCsvRow(
    { stream: entry.value, fileName: entryName, requiredColumns: INDEX_COLUMNS },
    (row) => {
      const header = readIndexRow(row, entryName);
      if (!header.ok) return header;
      index.set(documentKeyOf(row), {
        header: header.value,
        lines: new Map(),
        shareCount: undefined,
      });
      return ok(undefined);
    },
  );
  return result.ok ? ok(index) : result;
}

async function readLines(
  archive: ZipArchive,
  source: LineSource,
  index: DocumentIndex,
): Promise<Result<void>> {
  const { entryName, requiredColumns } = source;
  const entry = await archive.openEntry(entryName);
  if (!entry.ok) return entry;
  return forEachCsvRow({ stream: entry.value, fileName: entryName, requiredColumns }, (row) => {
    const scaleFactor = readScaleFactor(row, source.context);
    if (!scaleFactor.ok) return scaleFactor;
    const document = findDocument(row, index, entryName);
    if (!document.ok) return document;
    const line = translateLine(row, source.context, scaleFactor.value);
    if (!line.ok) return line;
    if (line.value) document.value.lines.set(lineKeyOf(line.value), line.value);
    return ok(undefined);
  });
}

async function readShareCounts(
  archive: ZipArchive,
  entryName: string,
  index: DocumentIndex,
): Promise<Result<void>> {
  const entry = await archive.openEntry(entryName);
  if (!entry.ok) return entry;
  return forEachCsvRow(
    { stream: entry.value, fileName: entryName, requiredColumns: SHARE_COUNT_COLUMNS },
    (row) => {
      const document = findDocument(row, index, entryName);
      if (!document.ok) return document;
      const shareCount = translateShareCount(row, entryName);
      if (!shareCount.ok) return shareCount;
      document.value.shareCount = shareCount.value;
      return ok(undefined);
    },
  );
}

function toStatements(
  index: DocumentIndex,
  type: StatementType,
): Result<readonly FinancialStatement[]> {
  const statements: FinancialStatement[] = [];
  for (const { header, lines, shareCount } of index.values()) {
    const statement = FinancialStatement.create({
      ...header,
      type,
      lines: [...lines.values()],
      shareCount,
    });
    if (!statement.ok) return statement;
    statements.push(statement.value);
  }
  return ok(statements);
}

/**
 * RF-ING-01: lê índice, DRE, BPA, BPP e composição do capital. Toda versão do índice vira um
 * registro; a CVM só publica linhas da maior, então as anteriores chegam vazias. A marca de versão
 * vigente é decidida depois, com as versões já gravadas, pela `StatementVersionPolicy`.
 */
export class CvmStatementParser implements FileParser<FinancialStatement> {
  readonly parserVersion = 'cvm-statement@1';

  async parse(filePath: string): Promise<Result<ParsedFile<FinancialStatement>>> {
    return withZipArchive(filePath, (archive) => this.parseArchive(archive, basename(filePath)));
  }

  private async parseArchive(
    archive: ZipArchive,
    fileName: string,
  ): Promise<Result<ParsedFile<FinancialStatement>>> {
    const entries = locateEntries(archive, fileName);
    if (!entries.ok) return entries;
    const { indexEntry, lineSources, shareCountEntry, type } = entries.value;

    const index = await readIndex(archive, indexEntry);
    if (!index.ok) return index;
    for (const source of lineSources) {
      const result = await readLines(archive, source, index.value);
      if (!result.ok) return result;
    }
    const shareCounts = await readShareCounts(archive, shareCountEntry, index.value);
    if (!shareCounts.ok) return shareCounts;

    const statements = toStatements(index.value, type);
    return statements.ok ? ok({ records: statements.value, warningCount: 0 }) : statements;
  }
}
