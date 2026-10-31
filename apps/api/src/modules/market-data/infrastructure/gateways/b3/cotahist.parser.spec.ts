import { afterEach, describe, expect, it } from 'vitest';

import {
  aQuoteRecord,
  buildCotahistZip,
  COTAHIST_HEADER,
} from '../../../../../../test/builders/cotahist.builder.js';
import { fixturePath } from '../../../../../../test/builders/fixtures.js';
import { removeTempFiles, writeTempFile } from '../../../../../../test/builders/temp-file.js';
import { buildZip } from '../../../../../../test/builders/zip-file.builder.js';
import type { Quote } from '../../../domain/value-objects/quote.vo.js';
import { CotahistParser } from './cotahist.parser.js';

const ENTRY = 'COTAHIST_D27102026.TXT';

async function parseFixture(): Promise<readonly Quote[]> {
  const result = await new CotahistParser().parse(fixturePath('b3/COTAHIST_D27102026.ZIP'));
  if (!result.ok) throw result.error;
  return result.value.records;
}

async function parseRecords(records: readonly string[], entryName = ENTRY) {
  const path = await writeTempFile('COTAHIST.ZIP', buildCotahistZip(records, entryName));
  return new CotahistParser().parse(path);
}

function quoteOf(quotes: readonly Quote[], ticker: string): Quote | undefined {
  return quotes.find((quote) => quote.ticker === ticker);
}

afterEach(removeTempFiles);

describe('COT-01 CotahistParser', () => {
  it('reads WEGE3 on 2026-10-27 with close 46.16 and volume 1003920441', async () => {
    const quotes = await parseFixture();

    const wege3 = quoteOf(quotes, 'WEGE3');
    expect(wege3?.sessionDate.toString()).toBe('2026-10-27');
    expect(wege3?.close.toString()).toBe('46.16');
    expect(wege3?.volume.toString()).toBe('1003920441');
  });
});

describe('UPL-07 CotahistParser', () => {
  it('rejects a stored entry with one byte flipped in the close, instead of reading a wrong price', async () => {
    const data = Buffer.from([COTAHIST_HEADER, aQuoteRecord(), ''].join('\r\n'), 'latin1');
    const zip = buildZip([{ name: ENTRY, data, isStored: true }]);
    const closeOffset = 30 + ENTRY.length + COTAHIST_HEADER.length + 2 + 120;
    zip.writeUInt8(zip.readUInt8(closeOffset) ^ 0x01, closeOffset);
    const path = await writeTempFile('COTAHIST.ZIP', zip);

    const result = await new CotahistParser().parse(path);

    expect(result).toMatchObject({ ok: false, error: { code: 'ZIP_CORRUPTED' } });
  });
});

describe('COT-02 CotahistParser', () => {
  it('keeps only TIPREG 01, TPMERC 010 and CODBDI 02 from the real file', async () => {
    const quotes = await parseFixture();

    expect(quotes.map((quote) => quote.ticker).sort()).toEqual([
      'IBOV11',
      'ITUB4',
      'PETR4',
      'VALE3',
      'WEGE3',
    ]);
  });

  it.each([
    ['another BDI', { bdi: '96' }],
    ['another market', { market: '020' }],
  ])('discards %s', async (_case, options) => {
    const result = await parseRecords([aQuoteRecord(options)]);

    expect(result.ok && result.value.records).toEqual([]);
  });

  it('does not validate prices of a discarded record', async () => {
    const result = await parseRecords([aQuoteRecord({ bdi: '96', lastPrice: 'ABC' })]);

    expect(result.ok).toBe(true);
  });
});

describe('COT-03 CotahistParser', () => {
  it('divides the real IBOV11 close by its FATCOT of 100', async () => {
    const quotes = await parseFixture();

    expect(quoteOf(quotes, 'IBOV11')?.close.toString()).toBe('1757.87');
  });

  it('divides by a FATCOT of 1000 keeping the decimals', async () => {
    const result = await parseRecords([aQuoteRecord({ lastPrice: '1234567', factor: '1000' })]);

    expect(result.ok && result.value.records[0]?.close.toString()).toBe('12.34567');
  });

  it('keeps the close unchanged with a FATCOT of 1', async () => {
    const result = await parseRecords([aQuoteRecord({ lastPrice: '4616', factor: '1' })]);

    expect(result.ok && result.value.records[0]?.close.toString()).toBe('46.16');
  });
});

describe('COT-04 CotahistParser', () => {
  it('reads close, volume, trade count, quantity, ESPECI and ISIN per ticker and session', async () => {
    const quotes = await parseFixture();

    const wege3 = quoteOf(quotes, 'WEGE3');
    expect(wege3?.close.toString()).toBe('46.16');
    expect(wege3?.volume.toString()).toBe('1003920441');
    expect(wege3?.tradeCount).toBe(69981);
    expect(wege3?.quantity.toString()).toBe('21786700');
    expect(wege3?.specification).toBe('ON      NM');
    expect(wege3?.isin).toBe('BRWEGEACNOR0');
  });

  it('keeps a ticker outside the Ticker pattern, like B3SA3', async () => {
    const result = await parseRecords([aQuoteRecord({ ticker: 'B3SA3' })]);

    expect(result.ok && result.value.records[0]?.ticker).toBe('B3SA3');
  });
});

describe('COT-05 CotahistParser', () => {
  it.each(['COTAHIST_A2026.TXT', 'COTAHIST_M102026.TXT', 'COTAHIST_D27102026.TXT'])(
    'accepts %s with the same parser',
    async (entryName) => {
      const result = await parseRecords([aQuoteRecord()], entryName);

      expect(result.ok && result.value.records.map((quote) => quote.ticker)).toEqual(['WEGE3']);
    },
  );

  it('reads every session of a longer file', async () => {
    const result = await parseRecords(
      [aQuoteRecord({ date: '20260102' }), aQuoteRecord({ date: '20260105' })],
      'COTAHIST_A2026.TXT',
    );

    expect(result.ok && result.value.records.map((quote) => quote.sessionDate.toString())).toEqual([
      '2026-01-02',
      '2026-01-05',
    ]);
  });

  it('does not validate the footer count against the records', async () => {
    const quotes = await parseFixture();

    expect(quotes).toHaveLength(5);
  });
});

describe('REL-05 CotahistParser', () => {
  async function expectInvalidField(record: string, field: string): Promise<void> {
    const result = await parseRecords([record]);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(`Layout do arquivo ${ENTRY} mudou: campo ${field} inválido`);
  }

  it('reads the real record whose name came in UTF-8 inside the Latin-1 file', async () => {
    const realRecord =
      '012026102252FR0T5L      017FROTA OCE\u00c3\u0082NIPNA*         R$  ' +
      '0000000000005000000000000500000000000050000000000005000000000000500000000000000000' +
      '00000000000001000000000006930312000000000000034652000000000000009999123100010000' +
      '000000000000BRFR0TACNPA9109';

    const result = await parseRecords([realRecord]);

    expect(result.ok && result.value.records).toEqual([]);
  });

  it('keeps the fields aligned when a kept record has a name in UTF-8', async () => {
    const record = `${aQuoteRecord().slice(0, 27)}OCE\u00c3\u0082NICA${aQuoteRecord().slice(35)}`;

    const result = await parseRecords([record]);

    expect(result.ok && result.value.records[0]?.close.toString()).toBe('46.16');
  });

  it('still fails when a record with a UTF-8 name lacks one character', async () => {
    const record = `${aQuoteRecord().slice(0, 27)}OCE\u00c3\u0082NICA${aQuoteRecord().slice(37)}`;

    await expectInvalidField(record, 'TAMANHO_DO_REGISTRO');
  });

  it('fails on a record without 245 characters', async () => {
    await expectInvalidField(aQuoteRecord().slice(0, 244), 'TAMANHO_DO_REGISTRO');
    await expectInvalidField(`${aQuoteRecord()}0`, 'TAMANHO_DO_REGISTRO');
  });

  it.each([
    ['DATA', { date: '20261301' }],
    ['DATA', { date: '2026AB27' }],
    ['TPMERC', { market: 'ABC' }],
    ['CODNEG', { ticker: '' }],
    ['PREULT', { lastPrice: 'ABC' }],
    ['TOTNEG', { trades: 'XX' }],
    ['QUATOT', { quantity: 'XX' }],
    ['VOLTOT', { volume: 'XX' }],
    ['FATCOT', { factor: 'X' }],
    ['FATCOT', { factor: '0' }],
    ['CODISI', { isin: '            ' }],
  ])('fails on an invalid key field %s', async (field, options) => {
    await expectInvalidField(aQuoteRecord(options), field);
  });

  it('validates DATA and TPMERC even on a discarded record', async () => {
    await expectInvalidField(aQuoteRecord({ bdi: '96', date: '20261301' }), 'DATA');
  });

  it('fails on an unknown record type', async () => {
    await expectInvalidField('77'.padEnd(245, '0'), 'TIPREG');
  });

  it('fails when the file does not start with the header record', async () => {
    const zip = buildZip([{ name: ENTRY, data: Buffer.from(`${aQuoteRecord()}\r\n`) }]);
    const path = await writeTempFile('COTAHIST.ZIP', zip);

    const result = await new CotahistParser().parse(path);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(`Layout do arquivo ${ENTRY} mudou: campo TIPREG inválido`);
  });

  it('fails on an empty entry', async () => {
    const zip = buildZip([{ name: ENTRY, data: Buffer.from('') }]);
    const path = await writeTempFile('COTAHIST.ZIP', zip);

    const result = await new CotahistParser().parse(path);

    expect(result.ok).toBe(false);
  });

  it('REL-04 fails when the ZIP has no COTAHIST entry', async () => {
    const zip = buildZip([{ name: 'outro.txt', data: Buffer.from(COTAHIST_HEADER) }]);
    const path = await writeTempFile('COTAHIST_D27102026.ZIP', zip);

    const result = await new CotahistParser().parse(path);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo COTAHIST_D27102026.ZIP mudou: coluna COTAHIST_<PERÍODO>.TXT ausente',
    );
  });

  it('UPL-10 returns the ZIP error found while reading', async () => {
    const data = Buffer.from(`${COTAHIST_HEADER}\r\n${'0'.repeat(5_000_000)}`);
    const zip = buildZip([{ name: ENTRY, data, declaredUncompressedSize: 1000 }]);
    const path = await writeTempFile('COTAHIST.ZIP', zip);

    const result = await new CotahistParser().parse(path);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('ZIP_BOMB');
  });
});
