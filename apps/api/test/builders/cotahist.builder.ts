import { buildZip } from './zip-file.builder.js';

const RECORD_LENGTH = 245;

export interface QuoteRecordOptions {
  readonly date?: string;
  readonly bdi?: string;
  readonly ticker?: string;
  readonly market?: string;
  readonly specification?: string;
  readonly lastPrice?: string;
  readonly trades?: string;
  readonly quantity?: string;
  readonly volume?: string;
  readonly factor?: string;
  readonly isin?: string;
}

/** Registro `01` com os campos nas posições de 02 §2 e o resto preenchido com zeros. */
export function aQuoteRecord(options: QuoteRecordOptions = {}): string {
  let record = '0'.repeat(RECORD_LENGTH);
  const put = (firstPosition: number, value: string): void => {
    record =
      record.slice(0, firstPosition - 1) + value + record.slice(firstPosition - 1 + value.length);
  };
  put(1, '01');
  put(3, options.date ?? '20261027');
  put(11, options.bdi ?? '02');
  put(13, (options.ticker ?? 'WEGE3').padEnd(12));
  put(25, options.market ?? '010');
  put(28, 'WEG'.padEnd(12));
  put(40, (options.specification ?? 'ON      NM').padEnd(10));
  put(109, (options.lastPrice ?? '4616').padStart(13, '0'));
  put(148, (options.trades ?? '10').padStart(5, '0'));
  put(153, (options.quantity ?? '100').padStart(18, '0'));
  put(171, (options.volume ?? '461600').padStart(18, '0'));
  put(211, (options.factor ?? '1').padStart(7, '0'));
  put(231, options.isin ?? 'BRWEGEACNOR0');
  return record;
}

export const COTAHIST_HEADER = '00COTAHIST.2026BOVESPA 20261027'.padEnd(RECORD_LENGTH);
export const COTAHIST_FOOTER = '99COTAHIST.2026BOVESPA 2026102700000018168'.padEnd(RECORD_LENGTH);

export function buildCotahistZip(
  records: readonly string[],
  entryName = 'COTAHIST_D27102026.TXT',
): Buffer {
  const lines = [COTAHIST_HEADER, ...records, COTAHIST_FOOTER, ''];
  return buildZip([{ name: entryName, data: Buffer.from(lines.join('\r\n'), 'latin1') }]);
}
