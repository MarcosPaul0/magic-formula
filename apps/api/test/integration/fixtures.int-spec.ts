import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

const API_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const FIXTURES = join(API_ROOT, 'test', 'fixtures');
const WEG_CNPJ = '84.429.695/0001-11';
const COTAHIST_RECORD_LENGTH = 245;

const SOURCE_HOSTS = [
  'dados.cvm.gov.br',
  'bvmf.bmfbovespa.com.br',
  'api.bcb.gov.br',
  'www.b3.com.br',
  'sistemaswebb3-listados.b3.com.br',
];
/** DL-10 confere as URLs que o provedor pede a um downloader fake: nomeia os hosts, sem rede. */
const FILES_NAMING_HOSTS_WITHOUT_NETWORK = ['test/integration/source-file-provider.int-spec.ts'];

/** Lê o diretório central direto: a verificação não pode depender do `ZipReader` da aplicação. */
function readZip(fileName: string): ReadonlyMap<string, Buffer> {
  const zip = readFileSync(join(FIXTURES, fileName));
  const endOfDirectory = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let cursor = zip.readUInt32LE(endOfDirectory + 16);
  const entries = new Map<string, Buffer>();
  for (let index = 0; index < zip.readUInt16LE(endOfDirectory + 10); index += 1) {
    const nameLength = zip.readUInt16LE(cursor + 28);
    const name = zip.toString('latin1', cursor + 46, cursor + 46 + nameLength);
    const local = zip.readUInt32LE(cursor + 42);
    const dataStart = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const compressed = zip.subarray(dataStart, dataStart + zip.readUInt32LE(cursor + 20));
    entries.set(name, inflateRawSync(compressed));
    cursor += 46 + nameLength + zip.readUInt16LE(cursor + 30) + zip.readUInt16LE(cursor + 32);
  }
  return entries;
}

function zipEntryLines(fileName: string, entryName: string): readonly string[] {
  const entry = readZip(fileName).get(entryName);
  if (!entry) throw new Error(`${fileName} sem a entrada ${entryName}`);
  return entry.toString('latin1').split('\r\n');
}

function statementEntries(prefix: string, year: string): readonly string[] {
  const statements = ['BPA_con', 'BPA_ind', 'BPP_con', 'BPP_ind', 'DRE_con', 'DRE_ind'];
  return [
    `${prefix}_cia_aberta_${year}.csv`,
    ...statements.map((statement) => `${prefix}_cia_aberta_${statement}_${year}.csv`),
    `${prefix}_cia_aberta_composicao_capital_${year}.csv`,
  ];
}

function listFiles(directory: string): readonly string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

function testCodeFiles(): readonly string[] {
  const roots = [join(API_ROOT, 'src'), join(API_ROOT, 'test')];
  return roots
    .flatMap((root) => listFiles(root))
    .filter((path) => !path.startsWith(FIXTURES) && !path.includes('/generated/'))
    .filter((path) => /\.(spec|int-spec)\.ts$/.test(path) || path.includes('/test/'))
    .filter((path) => path !== fileURLToPath(import.meta.url));
}

describe('END-01 reduced real fixtures', () => {
  it('keeps the CVM cadastre with WEG, a cancelled company, a repeated CNPJ and an empty market', () => {
    const lines = readFileSync(join(FIXTURES, 'cvm/cad_cia_aberta.csv'))
      .toString('latin1')
      .split('\r\n');
    const header = lines[0]?.split(';') ?? [];
    const rows = lines.slice(1).map((line) => line.split(';'));
    const market = header.indexOf('TP_MERC');
    const situation = header.indexOf('SIT');
    const rowsOf = (cnpj: string) => rows.filter((row) => row[0] === cnpj);

    expect(rowsOf(WEG_CNPJ)[0]?.[market]).toBe('BOLSA');
    expect(rows.some((row) => row[market] === 'BOLSA' && row[situation] === 'CANCELADA')).toBe(
      true,
    );
    expect(rowsOf('12.528.708/0001-07').map((row) => row[market])).toEqual([
      'BALCÃO ORGANIZADO',
      'BOLSA',
    ]);
    expect(rows.some((row) => row[0] !== '' && row[market] === '')).toBe(true);
  });

  it('keeps only the securities file in the FCA zip, with each case the parser handles', () => {
    const entryName = 'fca_cia_aberta_valor_mobiliario_2026.csv';
    const lines = zipEntryLines('cvm/fca_cia_aberta_2026.zip', entryName);

    expect([...readZip('cvm/fca_cia_aberta_2026.zip').keys()]).toEqual([entryName]);
    const header = lines[0]?.split(';') ?? [];
    const rows = lines.slice(1).map((line) => line.split(';'));
    const column = (name: string) => header.indexOf(name);
    const codes = rows.map((row) => row[column('Codigo_Negociacao')]);
    expect(codes).toEqual(expect.arrayContaining(['WEGE3', 'NÃO HÁ', 'N/A', '0000', 'INBR32']));
    const versions = rows.filter((row) => row[0] === '00.000.000/0001-91');
    expect(versions.map((row) => row[column('Versao')])).toEqual(['2', '3']);
    const brfs = rows.find((row) => row[column('Codigo_Negociacao')] === 'BRFS3');
    expect(brfs?.[column('Data_Fim_Negociacao')]).toBe('2025-09-22');
    const securities = rows.map((row) => row[column('Valor_Mobiliario')]);
    expect(securities).toContain('Debêntures');
    expect(securities).toContain('Certificados de depósito de valores mobiliários');
  });

  it('keeps the WEG Q2 2026 account 3.05 and the index, versions and scale cases in the ITR zip', () => {
    const fileName = 'cvm/itr_cia_aberta_2026.zip';

    expect([...readZip(fileName).keys()]).toEqual(statementEntries('itr', '2026'));
    const income = zipEntryLines(fileName, 'itr_cia_aberta_DRE_con_2026.csv');
    expect(
      income.some(
        (line) =>
          line.startsWith(WEG_CNPJ) &&
          line.includes(';MIL;ÚLTIMO;2026-01-01;2026-06-30;3.05;') &&
          line.includes(';3805395.0000000000;'),
      ),
    ).toBe(true);
    expect(income.some((line) => line.includes(';UNIDADE;'))).toBe(true);
    const index = zipEntryLines(fileName, 'itr_cia_aberta_2026.csv');
    expect(index.filter((line) => line.startsWith('00.383.281/0001-09;2026-06-30;'))).toHaveLength(
      2,
    );
  });

  it('keeps WEG and a company with two versions in the DFP zip', () => {
    const fileName = 'cvm/dfp_cia_aberta_2025.zip';

    expect([...readZip(fileName).keys()]).toEqual(statementEntries('dfp', '2025'));
    const index = zipEntryLines(fileName, 'dfp_cia_aberta_2025.csv');
    expect(index.filter((line) => line.startsWith(`${WEG_CNPJ};2025-12-31;`))).toHaveLength(1);
    expect(index.filter((line) => line.startsWith('00.359.742/0001-08;'))).toHaveLength(2);
  });

  it('keeps the COTAHIST records intact, with the WEGE3 close of 2026-10-27', () => {
    const lines = zipEntryLines('b3/COTAHIST_D27102026.ZIP', 'COTAHIST_D27102026.TXT').filter(
      (line) => line !== '',
    );
    const quotes = lines.filter((line) => line.startsWith('01'));
    const wege = quotes.find((line) => line.slice(10, 24) === '02WEGE3       ');

    expect(lines.every((line) => line.length === COTAHIST_RECORD_LENGTH)).toBe(true);
    expect(lines[0]?.startsWith('00COTAHIST')).toBe(true);
    expect(lines.at(-1)?.startsWith('99COTAHIST')).toBe(true);
    expect(wege?.slice(108, 121)).toBe('0000000004616');
    expect(wege?.slice(170, 188)).toBe('000000100392044100');
    expect(quotes.some((line) => line.startsWith('WEGE', 12) && line.slice(10, 12) !== '02')).toBe(
      true,
    );
    expect(
      quotes.some((line) => line.slice(10, 12) === '02' && line.slice(210, 217) !== '0000001'),
    ).toBe(true);
  });

  it('keeps the whole IBOV 2025 file, with 250 closes', () => {
    const lines = readFileSync(join(FIXTURES, 'b3/ibov2025.csv')).toString('latin1').split('\r\n');
    const dayRows = lines.filter((line) => /^\d{1,2};/.test(line));
    const closes = dayRows
      .flatMap((line) => line.split(';').slice(1))
      .filter((cell) => cell !== '');

    expect(lines[0]).toBe('IBOV - 2025');
    expect(closes).toHaveLength(250);
    expect(closes).toContain('131.147,29');
  });

  it('keeps the B3 sector zip with its spreadsheet', () => {
    const entries = [...readZip('b3/ClassifSetorial.zip').entries()];

    expect(entries).toHaveLength(1);
    expect(entries[0]?.[0]).toMatch(/\.xlsx$/);
    expect(entries[0]?.[1].toString('latin1', 0, 2)).toBe('PK');
  });

  it('keeps the SGS 12 response of September 2026', () => {
    const body: unknown = JSON.parse(
      readFileSync(join(FIXTURES, 'bcb/sgs-12-2026-09.json'), 'utf8'),
    );

    expect(body).toEqual(expect.arrayContaining([{ data: '01/09/2026', valor: '0.051660' }]));
    expect(Array.isArray(body) && body.length).toBeGreaterThanOrEqual(20);
  });

  it('documents origin, date and the one-off fetches in the README', () => {
    const readme = readFileSync(join(FIXTURES, 'README.md'), 'utf8');

    expect(readme).toContain('2026-10-30');
    expect(readme).toContain('Fora do doc 02');
    for (const name of ['ibov2025.csv', 'ClassifSetorial.zip', 'sgs-12-2026-09.json']) {
      expect(readme).toContain(name);
    }
  });

  it('never names an official source host in test code, so no test can reach the network', () => {
    const offenders = testCodeFiles()
      .filter((path) => !FILES_NAMING_HOSTS_WITHOUT_NETWORK.includes(relative(API_ROOT, path)))
      .filter((path) => {
        const code = readFileSync(path, 'utf8');
        return SOURCE_HOSTS.some((host) => code.includes(`://${host}`));
      })
      .map((path) => relative(API_ROOT, path));

    expect(offenders).toEqual([]);
  });
});
