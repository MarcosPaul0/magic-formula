import { readFile } from 'node:fs/promises';

import { afterEach, describe, expect, it } from 'vitest';

import { fixturePath } from '../../../../../test/builders/fixtures.js';
import { removeTempFiles, writeTempFile } from '../../../../../test/builders/temp-file.js';
import { buildZip } from '../../../../../test/builders/zip-file.builder.js';
import { OfficialFileTypeDetector } from './file-type.detector.js';

const detector = new OfficialFileTypeDetector();

const CAD = 'cvm/cad_cia_aberta.csv';
const FCA = 'cvm/fca_cia_aberta_2026.zip';
const ITR = 'cvm/itr_cia_aberta_2026.zip';
const DFP = 'cvm/dfp_cia_aberta_2025.zip';
const COTAHIST = 'b3/COTAHIST_D27102026.ZIP';
const IBOV = 'b3/ibov2025.csv';
const SECTORS = 'b3/ClassifSetorial.zip';

async function detectText(fileName: string, content: Buffer | string) {
  return detector.detect(await writeTempFile('upload.bin', content), fileName);
}

afterEach(removeTempFiles);

describe('RF-ING-07 OfficialFileTypeDetector', () => {
  it.each([
    [CAD, 'cad_cia_aberta.csv', 'CVM_COMPANIES'],
    [FCA, 'fca_cia_aberta_2026.zip', 'CVM_TICKERS'],
    [ITR, 'itr_cia_aberta_2026.zip', 'CVM_QUARTERLY'],
    [DFP, 'dfp_cia_aberta_2025.zip', 'CVM_ANNUAL'],
    [COTAHIST, 'COTAHIST_D27102026.ZIP', 'B3_QUOTES'],
    [IBOV, 'ibov2025.csv', 'B3_IBOVESPA'],
    [SECTORS, 'ClassifSetorial.zip', 'B3_SECTORS'],
  ])('detects %s named %s as %s', async (fixture, fileName, type) => {
    const result = await detector.detect(fixturePath(fixture), fileName);

    expect(result.ok && result.value).toBe(type);
  });

  it('goes by the content when the name is unknown', async () => {
    const result = await detector.detect(fixturePath(ITR), 'download (1).zip');

    expect(result.ok && result.value).toBe('CVM_QUARTERLY');
  });

  it('accepts the name in lower case and with a path', async () => {
    const result = await detector.detect(fixturePath(COTAHIST), 'c:/downloads/cotahist_a2026.zip');

    expect(result.ok && result.value).toBe('B3_QUOTES');
  });

  it('detects a spreadsheet by its content', async () => {
    const xlsx = buildZip([{ name: 'xl/workbook.xml', data: Buffer.from('<x/>') }]);

    const result = await detectText('relatorio.xlsx', xlsx);

    expect(result.ok && result.value).toBe('B3_SECTORS');
  });

  it('reads only the head of a large text file', async () => {
    const big = Buffer.concat([
      Buffer.from('IBOV - 2025\r\n'),
      Buffer.alloc(200 * 1024, '0'),
      Buffer.from([0]),
    ]);

    const result = await detectText('ibov2025.csv', big);

    expect(result.ok && result.value).toBe('B3_IBOVESPA');
  });
});

describe('UPL-06 OfficialFileTypeDetector', () => {
  it.each([
    [DFP, 'itr_cia_aberta_2025.zip', 'ITR da CVM', 'DFP da CVM'],
    [ITR, 'COTAHIST_A2026.ZIP', 'COTAHIST da B3', 'ITR da CVM'],
    [IBOV, 'cad_cia_aberta.csv', 'cadastro da CVM', 'Ibovespa da B3'],
    [SECTORS, 'fca_cia_aberta_2026.zip', 'FCA da CVM', 'classificação setorial da B3'],
  ])('rejects %s named %s and names both types', async (fixture, fileName, byName, byContent) => {
    const result = await detector.detect(fixturePath(fixture), fileName);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_FILE_TYPE_MISMATCH');
    expect(result.error.message).toContain(fileName);
    expect(result.error.message).toContain(byName);
    expect(result.error.message).toContain(byContent);
  });
});

describe('UPL-07 OfficialFileTypeDetector', () => {
  it('rejects a corrupted ZIP', async () => {
    const original = await readFile(fixturePath(ITR));

    const result = await detectText('itr_cia_aberta_2026.zip', original.subarray(0, 200));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('ZIP_CORRUPTED');
    expect(result.error.message).toContain('corrompido');
  });

  it('rejects a file named as ZIP that is not one', async () => {
    const result = await detectText('itr_cia_aberta_2026.zip', 'texto');

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('ZIP_CORRUPTED');
  });

  it('rejects a ZIP with an unsafe entry path', async () => {
    const zip = buildZip([{ name: '../itr_cia_aberta_2026.csv', data: Buffer.from('a') }]);

    const result = await detectText('itr_cia_aberta_2026.zip', zip);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('ZIP_UNSAFE_PATH');
  });

  it.each([
    ['a text file', 'dados.csv', 'coluna1;coluna2\r\n1;2\r\n'],
    ['a known name with an unknown layout', 'cad_cia_aberta.csv', 'coluna1;coluna2\r\n'],
    ['an empty file', 'cad_cia_aberta.csv', ''],
  ])('rejects %s of unknown layout', async (_case, fileName, content) => {
    const result = await detectText(fileName, content);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_UNKNOWN_FILE_LAYOUT');
    expect(result.error.message).toContain(fileName);
  });

  it('rejects a ZIP with unknown entries', async () => {
    const zip = buildZip([{ name: 'outro.csv', data: Buffer.from('a;b') }]);

    const result = await detectText('itr_cia_aberta_2026.zip', zip);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_UNKNOWN_FILE_LAYOUT');
  });

  it('rejects a COTAHIST entry without the header record', async () => {
    const zip = buildZip([{ name: 'COTAHIST_D27102026.TXT', data: Buffer.from('lixo\r\n') }]);

    const result = await detectText('COTAHIST_D27102026.ZIP', zip);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_UNKNOWN_FILE_LAYOUT');
  });

  it('rejects a CSV saved in UTF-8, which would spoil the accents', async () => {
    const result = await detectText(
      'cad_cia_aberta.csv',
      Buffer.from('CNPJ_CIA;DENOM_SOCIAL;SIT\r\n1;AÇOS VILLARES SA;ATIVO\r\n', 'utf8'),
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_INVALID_ENCODING');
    expect(result.error.message).toContain('Latin-1');
  });

  it('rejects a UTF-16 file', async () => {
    const result = await detectText('ibov2025.csv', Buffer.from('IBOV - 2025\r\n', 'utf16le'));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_INVALID_ENCODING');
  });

  it('rejects a UTF-8 CSV inside a ZIP', async () => {
    const zip = buildZip([
      { name: 'itr_cia_aberta_2026.csv', data: Buffer.from('CNPJ_CIA;Ação\r\n', 'utf8') },
    ]);

    const result = await detectText('itr_cia_aberta_2026.zip', zip);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_INVALID_ENCODING');
  });

  it('accepts accents in Latin-1', async () => {
    const result = await detectText(
      'cad_cia_aberta.csv',
      Buffer.from('CNPJ_CIA;DENOM_SOCIAL;SIT\r\n1;AÇOS VILLARES SA;ATIVO\r\n', 'latin1'),
    );

    expect(result.ok && result.value).toBe('CVM_COMPANIES');
  });

  it('UPL-10 rejects a ZIP that declares too many bytes', async () => {
    const zip = buildZip([
      {
        name: 'itr_cia_aberta_2026.csv',
        data: Buffer.alloc(100, 'a'),
        declaredUncompressedSize: 3 * 1024 ** 3,
      },
    ]);

    const result = await detectText('itr_cia_aberta_2026.zip', zip);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('ZIP_BOMB');
  });
});
