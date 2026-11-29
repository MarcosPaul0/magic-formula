import { afterEach, describe, expect, it } from 'vitest';

import { fixturePath } from '../../../../../../test/builders/fixtures.js';
import {
  buildSectorWorkbook,
  SECTOR_HEADER_ROW,
} from '../../../../../../test/builders/sector-workbook.builder.js';
import { removeTempFiles, writeTempFile } from '../../../../../../test/builders/temp-file.js';
import { buildZip } from '../../../../../../test/builders/zip-file.builder.js';
import type { SectorClassification } from '../../../domain/value-objects/sector-classification.vo.js';
import { SectorClassificationParser } from './sector-classification.parser.js';

const FILE = 'ClassifSetorial.xlsx';

async function parseFixture(): Promise<readonly SectorClassification[]> {
  const result = await new SectorClassificationParser().parse(
    fixturePath('b3/ClassifSetorial.zip'),
  );
  if (!result.ok) throw result.error;
  return result.value.records;
}

async function parseRows(rows: readonly (readonly string[])[]) {
  const path = await writeTempFile(FILE, await buildSectorWorkbook(rows));
  return new SectorClassificationParser().parse(path);
}

function issuer(
  classifications: readonly SectorClassification[],
  code: string,
): SectorClassification | undefined {
  return classifications.find((classification) => classification.issuerCode === code);
}

afterEach(removeTempFiles);

describe('SET-05 SectorClassificationParser', () => {
  it('rejects a sheet with only headers, naming the missing issuer code', async () => {
    const result = await parseRows([SECTOR_HEADER_ROW]);

    expect(result).toMatchObject({ ok: false, error: { code: 'MARKET_DATA_LAYOUT_CHANGED' } });
    if (result.ok) return;
    expect(result.error.message).toContain('CÓDIGO');
  });
});

describe('SET-01 SectorClassificationParser', () => {
  it('reads every field of an issuer from the official ZIP', async () => {
    const classifications = await parseFixture();

    const petr = issuer(classifications, 'PETR');
    expect(petr?.economicSector).toBe('Petróleo, Gás e Biocombustíveis');
    expect(petr?.subsector).toBe('Petróleo, Gás e Biocombustíveis');
    expect(petr?.segment).toBe('Exploração, Refino e Distribuição');
    expect(petr?.tradingName).toBe('PETROBRAS');
    expect(petr?.listingSegment).toBe('Nível 2');
  });

  it('reads one record per issuer of the official sheet', async () => {
    const classifications = await parseFixture();

    expect(classifications).toHaveLength(379);
  });

  it('accepts the XLSX itself', async () => {
    const result = await parseRows([
      SECTOR_HEADER_ROW,
      ['Materiais Básicos', 'Mineração', 'Minerais Metálicos', 'BRADESPAR', 'BRAP', 'Nível 1'],
    ]);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.records).toHaveLength(1);
    expect(result.value.records[0]?.economicSector).toBe('Materiais Básicos');
    expect(result.value.records[0]?.issuerCode).toBe('BRAP');
  });

  it('reads an empty listing segment as absent', async () => {
    const result = await parseRows([
      SECTOR_HEADER_ROW,
      ['Materiais Básicos', 'Mineração', 'Minerais Metálicos', 'BRADESPAR', 'BRAP', ''],
    ]);

    expect(result.ok && result.value.records[0]?.listingSegment).toBeUndefined();
  });

  it('skips a row without an issuer code', async () => {
    const result = await parseRows([
      SECTOR_HEADER_ROW,
      ['Materiais Básicos', 'Mineração', 'Minerais Metálicos', '', '', ''],
      ['', '', '', 'BRADESPAR', 'BRAP', 'Nível 1'],
    ]);

    expect(result.ok && result.value.records.map((item) => item.issuerCode)).toEqual(['BRAP']);
  });
});

describe('SET-02 SectorClassificationParser', () => {
  it('inherits the three levels from the previous row of the real sheet', async () => {
    const classifications = await parseFixture();

    const prio = issuer(classifications, 'PRIO');
    expect(prio?.economicSector).toBe('Petróleo, Gás e Biocombustíveis');
    expect(prio?.subsector).toBe('Petróleo, Gás e Biocombustíveis');
    expect(prio?.segment).toBe('Exploração, Refino e Distribuição');
  });

  it('inherits only the blank levels', async () => {
    const classifications = await parseFixture();

    const lupa = issuer(classifications, 'LUPA');
    expect(lupa?.economicSector).toBe('Petróleo, Gás e Biocombustíveis');
    expect(lupa?.subsector).toBe('Petróleo, Gás e Biocombustíveis');
    expect(lupa?.segment).toBe('Equipamentos e Serviços');
    const ctba = issuer(classifications, 'CTBA');
    expect(ctba?.subsector).toBe('Outros Títulos');
    expect(ctba?.segment).toBe('Outros Títulos');
  });

  it('fails when the first data row has nothing to inherit', async () => {
    const result = await parseRows([SECTOR_HEADER_ROW, ['', '', '', 'BRADESPAR', 'BRAP', 'N1']]);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      `Layout do arquivo ${FILE} mudou: campo SETOR ECONÔMICO inválido`,
    );
  });
});

describe('SET-03 SectorClassificationParser', () => {
  it('skips the repeated header rows of the real sheet', async () => {
    const classifications = await parseFixture();

    const codes = classifications.map((classification) => classification.issuerCode);
    expect(codes).not.toContain('CÓDIGO');
    expect(classifications.map((item) => item.economicSector)).not.toContain('SETOR ECONÔMICO');
    expect(classifications.map((item) => item.tradingName)).not.toContain('NOME DE PREGÃO');
    expect(issuer(classifications, 'AURA')?.economicSector).toBe('Materiais Básicos');
  });

  it.each([
    ['the long title', SECTOR_HEADER_ROW],
    ['the two-line title', ['SETOR', 'SUBSETOR', 'SEGMENTO', 'EMISSOR', '', '']],
  ])('skips %s in the middle of the sheet', async (_case, repeated) => {
    const result = await parseRows([
      SECTOR_HEADER_ROW,
      ['Consumo', 'Comércio', 'Roupas', 'RENNER', 'LREN', 'Novo Mercado'],
      repeated,
      ['', '', '', 'GRAZZIOTIN', 'CGRA', 'Básico Bolsa'],
    ]);

    expect(result.ok && result.value.records.map((item) => item.economicSector)).toEqual([
      'Consumo',
      'Consumo',
    ]);
  });
});

describe('REL-04 SectorClassificationParser', () => {
  it.each(SECTOR_HEADER_ROW)('fails when the header lacks %s', async (missing) => {
    const header = SECTOR_HEADER_ROW.map((cell) => (cell === missing ? 'OUTRA' : cell));

    const result = await parseRows([header]);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(`Layout do arquivo ${FILE} mudou: coluna ${missing} ausente`);
  });

  it('fails on a data row without a trading name', async () => {
    const result = await parseRows([
      SECTOR_HEADER_ROW,
      ['Consumo', 'Comércio', 'Roupas', '', 'LREN', 'Novo Mercado'],
    ]);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      `Layout do arquivo ${FILE} mudou: campo NOME DE PREGÃO inválido`,
    );
  });

  it('fails when the ZIP has no spreadsheet', async () => {
    const zip = buildZip([{ name: 'leia-me.txt', data: Buffer.from('x') }]);
    const path = await writeTempFile('ClassifSetorial.zip', zip);

    const result = await new SectorClassificationParser().parse(path);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo ClassifSetorial.zip mudou: coluna <planilha>.xlsx ausente',
    );
  });
});

describe('UPL-07 SectorClassificationParser', () => {
  it('returns the ZIP error for a damaged file', async () => {
    const path = await writeTempFile('ClassifSetorial.zip', 'não é zip');

    const result = await new SectorClassificationParser().parse(path);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('ZIP_CORRUPTED');
  });

  it('rejects a file that looks like a spreadsheet but holds none', async () => {
    const xlsx = buildZip([{ name: 'xl/workbook.xml', data: Buffer.from('isto não é xml') }]);
    const path = await writeTempFile(FILE, xlsx);

    const result = await new SectorClassificationParser().parse(path);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_LAYOUT_CHANGED');
  });

  it('UPL-10 rejects a spreadsheet part that passes the compression limit while reading', async () => {
    const xlsx = buildZip([
      {
        name: 'xl/workbook.xml',
        data: Buffer.alloc(5_000_000, 'a'),
        declaredUncompressedSize: 1000,
      },
    ]);
    const path = await writeTempFile(FILE, xlsx);

    const result = await new SectorClassificationParser().parse(path);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('ZIP_BOMB');
  });

  it('UPL-10 rejects the bomb inside the spreadsheet of a ZIP', async () => {
    const xlsx = buildZip([
      {
        name: 'xl/workbook.xml',
        data: Buffer.alloc(5_000_000, 'a'),
        declaredUncompressedSize: 1000,
      },
    ]);
    const zip = buildZip([{ name: 'planilha.xlsx', data: xlsx, isStored: true }]);
    const path = await writeTempFile('ClassifSetorial.zip', zip);

    const result = await new SectorClassificationParser().parse(path);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('ZIP_BOMB');
  });
});
