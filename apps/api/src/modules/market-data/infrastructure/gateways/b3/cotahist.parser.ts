import { basename } from 'node:path';
import type { Readable } from 'node:stream';

import { DomainError, err, ok, type Result } from '@mf/shared-kernel';

import { Latin1LineReader } from '../../../../../shared/infrastructure/files/latin1-line-reader.js';
import type { ZipArchive } from '../../../../../shared/infrastructure/files/zip-reader.js';
import type { FileParser, ParsedFile } from '../../../application/ports/file-parser.port.js';
import { FileLayoutChangedError } from '../../../domain/errors/file-layout-changed.error.js';
import type { Quote } from '../../../domain/value-objects/quote.vo.js';
import { withZipArchive } from '../zip-archive.js';
import { translateQuoteRecord } from './cotahist-quote.translator.js';

const QUOTES_ENTRY = /COTAHIST/i;
const QUOTES_ENTRY_LABEL = 'COTAHIST_<PERÍODO>.TXT';
const HEADER_RECORD = '00';
const QUOTE_RECORD = '01';
const FOOTER_RECORD = '99';

/** O rodapé informa uma contagem de registros que o sistema não usa: arquivo anual, mensal ou diário. */
async function readQuotes(stream: Readable, fileName: string): Promise<Result<readonly Quote[]>> {
  const quotes: Quote[] = [];
  let hasHeader = false;
  for await (const line of new Latin1LineReader().lines(stream)) {
    if (line === '') continue;
    const recordType = line.slice(0, 2);
    if (!hasHeader && recordType !== HEADER_RECORD) {
      return err(FileLayoutChangedError.invalidField(fileName, 'TIPREG'));
    }
    hasHeader = true;
    if (recordType === HEADER_RECORD || recordType === FOOTER_RECORD) continue;
    if (recordType !== QUOTE_RECORD) {
      return err(FileLayoutChangedError.invalidField(fileName, 'TIPREG'));
    }
    const quote = translateQuoteRecord(line, fileName);
    if (!quote.ok) return quote;
    if (quote.value) quotes.push(quote.value);
  }
  return hasHeader ? ok(quotes) : err(FileLayoutChangedError.invalidField(fileName, 'TIPREG'));
}

async function readEntry(
  archive: ZipArchive,
  entryName: string,
): Promise<Result<readonly Quote[]>> {
  const entry = await archive.openEntry(entryName);
  if (!entry.ok) return entry;
  try {
    return await readQuotes(entry.value, entryName);
  } catch (error) {
    if (error instanceof DomainError) return err(error);
    throw error;
  }
}

/** RF-ING-04: mesmo parser para os arquivos anual, mensal e diário (COT-05). */
export class CotahistParser implements FileParser<Quote> {
  readonly parserVersion = 'cotahist@1';

  async parse(filePath: string): Promise<Result<ParsedFile<Quote>>> {
    return withZipArchive(filePath, async (archive) => {
      const entry = archive.entries().find((candidate) => QUOTES_ENTRY.test(candidate.name));
      if (!entry) {
        const fileName = basename(filePath);
        return err(FileLayoutChangedError.missingColumn(fileName, QUOTES_ENTRY_LABEL));
      }
      const quotes = await readEntry(archive, entry.name);
      return quotes.ok ? ok({ records: quotes.value, warningCount: 0 }) : quotes;
    });
  }
}
