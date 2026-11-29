import { createReadStream } from 'node:fs';
import { basename } from 'node:path';
import type { Readable } from 'node:stream';

import { DomainError, err, ok, type Result } from '@mf/shared-kernel';

import type { ZipArchive } from '../../../../shared/infrastructure/files/zip-reader.js';
import type { FileTypeDetector } from '../../application/ports/file-type-detector.port.js';
import { FileTypeMismatchError } from '../../domain/errors/file-type-mismatch.error.js';
import { InvalidFileEncodingError } from '../../domain/errors/invalid-file-encoding.error.js';
import { UnknownFileLayoutError } from '../../domain/errors/unknown-file-layout.error.js';
import type { ImportSource } from '../../domain/value-objects/import-source.vo.js';
import { withZipArchive } from './zip-archive.js';

const HEAD_BYTES = 64 * 1024;
const ZIP_MAGIC = Buffer.from('PK');

const TYPE_BY_NAME: readonly (readonly [RegExp, ImportSource])[] = [
  [/^cad_cia_aberta.*\.csv$/i, 'CVM_COMPANIES'],
  [/^fca_cia_aberta_\d{4}\.zip$/i, 'CVM_TICKERS'],
  [/^itr_cia_aberta_\d{4}\.zip$/i, 'CVM_QUARTERLY'],
  [/^dfp_cia_aberta_\d{4}\.zip$/i, 'CVM_ANNUAL'],
  [/^cotahist_[adm]\d+\.zip$/i, 'B3_QUOTES'],
  [/^ibov.*\.csv$/i, 'B3_IBOVESPA'],
  [/^classifsetorial.*\.(?:zip|xlsx)$/i, 'B3_SECTORS'],
];

const TEXT_ENTRY_BY_TYPE: readonly (readonly [RegExp, ImportSource])[] = [
  [/^fca_cia_aberta_valor_mobiliario_\d{4}\.csv$/, 'CVM_TICKERS'],
  [/^itr_cia_aberta_\d{4}\.csv$/, 'CVM_QUARTERLY'],
  [/^dfp_cia_aberta_\d{4}\.csv$/, 'CVM_ANNUAL'],
  [/COTAHIST/i, 'B3_QUOTES'],
];
const COTAHIST_HEADER = /^00COTAHIST/;
const SPREADSHEET_ENTRY = /^xl\/workbook\.xml$|\.xlsx$/i;

const COMPANIES_HEADER = /^CNPJ_CIA;DENOM_SOCIAL;/;
const IBOVESPA_TITLE = /^IBOV - \d{4}/;

const TYPE_LABELS: Readonly<Record<ImportSource, string>> = {
  CVM_COMPANIES: 'cadastro da CVM',
  CVM_TICKERS: 'FCA da CVM',
  CVM_QUARTERLY: 'ITR da CVM',
  CVM_ANNUAL: 'DFP da CVM',
  B3_QUOTES: 'COTAHIST da B3',
  B3_IBOVESPA: 'Ibovespa da B3',
  B3_SECTORS: 'classificação setorial da B3',
  BCB_CDI: 'CDI do Banco Central',
};

function typeFromName(fileName: string): ImportSource | undefined {
  return TYPE_BY_NAME.find(([pattern]) => pattern.test(fileName))?.[1];
}

/** Lê só o começo da stream e a encerra: o tipo não depende do resto do arquivo. */
async function readHead(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let length = 0;
  const source: AsyncIterable<Buffer> = stream;
  for await (const chunk of source) {
    chunks.push(chunk);
    length += chunk.length;
    if (length >= HEAD_BYTES) break;
  }
  return Buffer.concat(chunks).subarray(0, HEAD_BYTES);
}

/**
 * Latin-1 aceita qualquer byte, então o erro se reconhece pelo contrário: `NUL` indica binário ou
 * UTF-16, e bytes altos que formam UTF-8 válido indicam um arquivo salvo em UTF-8.
 */
function hasLatin1Encoding(head: Buffer): boolean {
  if (head.includes(0)) return false;
  const isAscii = head.every((byte) => byte < 0x80);
  if (isAscii) return true;
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(head, { stream: true });
    return false;
  } catch {
    return true;
  }
}

function typeFromText(head: Buffer, fileName: string): Result<ImportSource> {
  if (!hasLatin1Encoding(head)) return err(new InvalidFileEncodingError(fileName));
  const text = head.toString('latin1');
  if (COMPANIES_HEADER.test(text)) return ok('CVM_COMPANIES');
  if (IBOVESPA_TITLE.test(text)) return ok('B3_IBOVESPA');
  return err(new UnknownFileLayoutError(fileName));
}

async function typeFromZip(archive: ZipArchive, fileName: string): Promise<Result<ImportSource>> {
  const names = archive.entries().map((entry) => entry.name);
  if (names.some((name) => SPREADSHEET_ENTRY.test(name))) return ok('B3_SECTORS');
  for (const [pattern, type] of TEXT_ENTRY_BY_TYPE) {
    const entryName = names.find((name) => pattern.test(name));
    if (entryName === undefined) continue;
    const entry = await archive.openEntry(entryName);
    if (!entry.ok) return entry;
    const head = await readHead(entry.value);
    if (!hasLatin1Encoding(head)) return err(new InvalidFileEncodingError(fileName));
    const isUnexpectedQuotes =
      type === 'B3_QUOTES' && !COTAHIST_HEADER.test(head.toString('latin1'));
    return isUnexpectedQuotes ? err(new UnknownFileLayoutError(fileName)) : ok(type);
  }
  return err(new UnknownFileLayoutError(fileName));
}

async function typeFromContent(filePath: string, fileName: string): Promise<Result<ImportSource>> {
  const head = await readHead(createReadStream(filePath, { end: HEAD_BYTES - 1 }));
  const isZip = head.subarray(0, ZIP_MAGIC.length).equals(ZIP_MAGIC);
  if (!isZip && !/\.(?:zip|xlsx)$/i.test(fileName)) return typeFromText(head, fileName);
  try {
    return await withZipArchive(filePath, (archive) => typeFromZip(archive, fileName));
  } catch (error) {
    if (error instanceof DomainError) return err(error);
    throw error;
  }
}

/** Nome desconhecido vale pelo conteúdo; só um nome que aponta para outro tipo é rejeitado. */
export class OfficialFileTypeDetector implements FileTypeDetector {
  async detect(filePath: string, fileName: string): Promise<Result<ImportSource>> {
    const displayName = basename(fileName);
    const fromContent = await typeFromContent(filePath, displayName);
    if (!fromContent.ok) return fromContent;
    const fromName = typeFromName(displayName);
    if (fromName && fromName !== fromContent.value) {
      return err(
        new FileTypeMismatchError(
          displayName,
          TYPE_LABELS[fromName],
          TYPE_LABELS[fromContent.value],
        ),
      );
    }
    return fromContent;
  }
}
