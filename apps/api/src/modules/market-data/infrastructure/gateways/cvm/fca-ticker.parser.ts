import { basename } from 'node:path';

import { Cnpj, err, ok, type Result, Ticker } from '@mf/shared-kernel';

import type { ZipArchive } from '../../../../../shared/infrastructure/files/zip-reader.js';
import type { FileParser, ParsedFile } from '../../../application/ports/file-parser.port.js';
import { FileLayoutChangedError } from '../../../domain/errors/file-layout-changed.error.js';
import { type ShareClass, TickerListing } from '../../../domain/model/ticker-listing.entity.js';
import { withZipArchive } from '../zip-archive.js';
import { type CsvRow, forEachCsvRow } from './cvm-csv.reader.js';

const SECURITIES_ENTRY = /^fca_cia_aberta_valor_mobiliario_\d{4}\.csv$/;
const SECURITIES_ENTRY_LABEL = 'fca_cia_aberta_valor_mobiliario_<ANO>.csv';
const VERSION_PATTERN = /^\d+$/;

const REQUIRED_COLUMNS = [
  'CNPJ_Companhia',
  'Versao',
  'Valor_Mobiliario',
  'Codigo_Negociacao',
  'Mercado',
  'Data_Fim_Negociacao',
  'Segmento',
] as const;

const SHARE_CLASS_BY_SECURITY: Readonly<Record<string, ShareClass>> = {
  'ações ordinárias': 'ON',
  'ações preferenciais': 'PN',
  units: 'UNIT',
};
const DEPOSITARY_CERTIFICATE_PREFIX = 'certificados de depósito';
const BDR_TEXT = 'bdr';

interface CompanySecurities {
  readonly cnpj: Cnpj;
  readonly version: number;
  readonly listings: TickerListing[];
  malformedCodeCount: number;
}

function toShareClass(security: string): ShareClass | undefined {
  const normalized = security.toLowerCase();
  if (normalized.includes(BDR_TEXT)) return 'BDR';
  if (normalized.startsWith(DEPOSITARY_CERTIFICATE_PREFIX)) return 'BDR';
  return SHARE_CLASS_BY_SECURITY[normalized];
}

function emptyToUndefined(value: string): string | undefined {
  return value === '' ? undefined : value;
}

/** Registra a linha na maior versão vista até aqui; FCA-03 descarta o resto ao mudar de versão. */
function collectRow(row: CsvRow, cnpj: Cnpj, securities: CompanySecurities): void {
  const shareClass = toShareClass(row('Valor_Mobiliario'));
  if (!shareClass) return;
  // Workaround: o FCA real traz código em minúsculas (`tgma3`).
  const code = row('Codigo_Negociacao').toUpperCase();
  if (code === '') return;
  const ticker = Ticker.create(code);
  if (!ticker.ok) {
    securities.malformedCodeCount += 1;
    return;
  }
  securities.listings.push(
    TickerListing.of({
      ticker: ticker.value,
      cnpj,
      shareClass,
      market: emptyToUndefined(row('Mercado')),
      listingSegment: emptyToUndefined(row('Segmento')),
      isActive: row('Data_Fim_Negociacao') === '',
    }),
  );
}

/** [Adaptação B3] O mesmo código em duas linhas vale uma vez; a linha ativa vence a encerrada. */
function uniqueByTicker(listings: readonly TickerListing[]): readonly TickerListing[] {
  const byTicker = new Map<string, TickerListing>();
  for (const listing of listings) {
    const stored = byTicker.get(listing.id);
    if (!stored?.isActive || listing.isActive) byTicker.set(listing.id, listing);
  }
  return [...byTicker.values()];
}

function securitiesEntryOf(archive: ZipArchive): string | undefined {
  return archive.entries().find((entry) => SECURITIES_ENTRY.test(entry.name))?.name;
}

/** RF-ING-03: liga CNPJ a ticker a partir de `fca_cia_aberta_valor_mobiliario_<ANO>.csv`. */
export class FcaTickerParser implements FileParser<TickerListing> {
  readonly parserVersion = 'fca-ticker@1';

  async parse(filePath: string): Promise<Result<ParsedFile<TickerListing>>> {
    return withZipArchive(filePath, (archive) => this.parseArchive(archive, basename(filePath)));
  }

  private async parseArchive(
    archive: ZipArchive,
    fileName: string,
  ): Promise<Result<ParsedFile<TickerListing>>> {
    const entryName = securitiesEntryOf(archive);
    if (entryName === undefined) {
      return err(FileLayoutChangedError.missingColumn(fileName, SECURITIES_ENTRY_LABEL));
    }
    const entry = await archive.openEntry(entryName);
    if (!entry.ok) return entry;

    const companies = new Map<string, CompanySecurities>();
    let invalidCnpjCount = 0;
    const result = await forEachCsvRow(
      { stream: entry.value, fileName: entryName, requiredColumns: REQUIRED_COLUMNS },
      (row) => {
        const cnpj = Cnpj.create(row('CNPJ_Companhia'));
        if (!cnpj.ok) {
          invalidCnpjCount += 1;
          return ok(undefined);
        }
        const rawVersion = row('Versao');
        if (!VERSION_PATTERN.test(rawVersion)) {
          return err(FileLayoutChangedError.invalidField(entryName, 'Versao'));
        }
        const version = Number(rawVersion);
        const stored = companies.get(cnpj.value.value);
        if (stored && version < stored.version) return ok(undefined);
        const securities =
          stored?.version === version
            ? stored
            : { cnpj: cnpj.value, version, listings: [], malformedCodeCount: 0 };
        companies.set(cnpj.value.value, securities);
        collectRow(row, cnpj.value, securities);
        return ok(undefined);
      },
    );
    if (!result.ok) return result;

    const kept = [...companies.values()];
    const malformedCodeCount = kept.reduce((sum, item) => sum + item.malformedCodeCount, 0);
    return ok({
      records: uniqueByTicker(kept.flatMap((item) => item.listings)),
      warningCount: invalidCnpjCount + malformedCodeCount,
      companiesInFile: kept.map((item) => item.cnpj),
    });
  }
}
