import { afterEach, describe, expect, it } from 'vitest';

import { fixturePath } from '../../../../../../test/builders/fixtures.js';
import { removeTempFiles, writeTempFile } from '../../../../../../test/builders/temp-file.js';
import { buildZip } from '../../../../../../test/builders/zip-file.builder.js';
import type { TickerListing } from '../../../domain/model/ticker-listing.entity.js';
import { FcaTickerParser } from './fca-ticker.parser.js';

const HEADER =
  'CNPJ_Companhia;Data_Referencia;Versao;ID_Documento;Nome_Empresarial;Valor_Mobiliario;Sigla_Classe_Acao_Preferencial;Classe_Acao_Preferencial;Codigo_Negociacao;Composicao_BDR_Unit;Mercado;Sigla_Entidade_Administradora;Entidade_Administradora;Data_Inicio_Negociacao;Data_Fim_Negociacao;Segmento;Data_Inicio_Listagem;Data_Fim_Listagem';
const WEG = '84.429.695/0001-11';
const ENTRY = 'fca_cia_aberta_valor_mobiliario_2026.csv';

function row(cnpj: string, version: number, security: string, code: string, endDate = ''): string {
  return `${cnpj};2026-01-01;${String(version)};1;X;${security};;;${code};;Bolsa;B3;B3;2020-01-01;${endDate};Novo Mercado;2020-01-01;`;
}

async function parseRows(rows: readonly string[], header = HEADER) {
  const csv = [header, ...rows, ''].join('\r\n');
  const zip = buildZip([{ name: ENTRY, data: Buffer.from(csv, 'latin1') }]);
  const path = await writeTempFile('fca_cia_aberta_2026.zip', zip);
  return new FcaTickerParser().parse(path);
}

async function parseFixture() {
  const result = await new FcaTickerParser().parse(fixturePath('cvm/fca_cia_aberta_2026.zip'));
  if (!result.ok) throw result.error;
  return result.value;
}

function byTicker(listings: readonly TickerListing[], ticker: string): TickerListing | undefined {
  return listings.find((listing) => listing.id === ticker);
}

afterEach(removeTempFiles);

describe('FCA-06 FcaTickerParser', () => {
  it('lists a company whose securities give no valid ticker among those in the file', async () => {
    const result = await parseRows([row(WEG, 1, 'Debêntures', '')]);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.records).toEqual([]);
    expect(result.value.companiesInFile?.map((cnpj) => cnpj.toFormatted())).toEqual([WEG]);
  });
});

describe('FCA-01 FcaTickerParser', () => {
  it('links WEGE3 to the WEG CNPJ, with class ON and segment Novo Mercado', async () => {
    const { records } = await parseFixture();

    const wege3 = byTicker(records, 'WEGE3');
    expect(wege3?.cnpj.toFormatted()).toBe('84.429.695/0001-11');
    expect(wege3?.shareClass).toBe('ON');
    expect(wege3?.listingSegment).toBe('Novo Mercado');
    expect(wege3?.market).toBe('Bolsa');
    expect(wege3?.isActive).toBe(true);
  });

  it.each([
    ['Ações Preferenciais', 'PN'],
    ['Units', 'UNIT'],
    ['BDRs', 'BDR'],
    ['Certificados de depósito de valores mobiliários', 'BDR'],
    ['CERTIFICADOS DE DEPÓSITO DE VALORES MOBILIÁRIOS', 'BDR'],
  ])('maps %s to class %s', async (security, shareClass) => {
    const result = await parseRows([row(WEG, 1, security, 'WEGE4')]);

    expect(result.ok && result.value.records[0]?.shareClass).toBe(shareClass);
  });

  it('reads the BDR of the official sample', async () => {
    const { records } = await parseFixture();

    expect(byTicker(records, 'INBR32')?.shareClass).toBe('BDR');
  });
});

describe('FCA-02 FcaTickerParser', () => {
  it('stores a security with Data_Fim_Negociacao as inactive', async () => {
    const { records } = await parseFixture();

    expect(byTicker(records, 'BRFS3')?.isActive).toBe(false);
    expect(byTicker(records, 'BBAS3')?.isActive).toBe(true);
  });

  it('lets the active line win over a closed line of the same code', async () => {
    const closed = row(WEG, 1, 'Ações Ordinárias', 'WEGE3', '2020-01-01');
    const active = row(WEG, 1, 'Ações Ordinárias', 'WEGE3');

    const closedFirst = await parseRows([closed, active]);
    const activeFirst = await parseRows([active, closed]);

    expect(closedFirst.ok && closedFirst.value.records.map((r) => r.isActive)).toEqual([true]);
    expect(activeFirst.ok && activeFirst.value.records.map((r) => r.isActive)).toEqual([true]);
  });
});

describe('FCA-03 FcaTickerParser', () => {
  it('uses only the highest Versao of a company', async () => {
    const { records } = await parseFixture();

    expect(byTicker(records, 'BBAS3')).toBeDefined();
    expect(byTicker(records, 'BBAS9')).toBeUndefined();
  });

  it('ignores the older version whatever the order of the lines', async () => {
    const older = row(WEG, 1, 'Ações Ordinárias', 'WEGE3');
    const newer = row(WEG, 2, 'Ações Ordinárias', 'WEGE4');

    const result = await parseRows([newer, older]);

    expect(result.ok && result.value.records.map((r) => r.id)).toEqual(['WEGE4']);
  });

  it('drops the older tickers when the highest version has no eligible security', async () => {
    const older = row(WEG, 1, 'Ações Ordinárias', 'WEGE3');
    const newer = row(WEG, 2, 'Debêntures', '');

    const result = await parseRows([older, newer]);

    expect(result.ok && result.value.records).toEqual([]);
  });

  it('counts a malformed code only when it is on the highest version', async () => {
    const older = row(WEG, 1, 'Ações Ordinárias', 'N/A');
    const newer = row(WEG, 2, 'Ações Ordinárias', 'WEGE3');

    const result = await parseRows([older, newer]);

    expect(result.ok && result.value.warningCount).toBe(0);
  });

  it('fails on a Versao that is not a number', async () => {
    const result = await parseRows([
      row(WEG, 1, 'Ações Ordinárias', 'WEGE3').replace(';1;1;', ';x;1;'),
    ]);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(`Layout do arquivo ${ENTRY} mudou: campo Versao inválido`);
  });
});

describe('FCA-04 FcaTickerParser', () => {
  it('skips malformed codes of the eligible classes and counts each one', async () => {
    const { records, warningCount } = await parseFixture();

    expect(records.map((listing) => listing.id).sort()).toEqual([
      'BBAS3',
      'BRFS3',
      'INBR32',
      'WEGE3',
    ]);
    expect(warningCount).toBe(3);
  });

  it.each([
    ['B3SA3', 'B3SA3'],
    ['EQMA3B', 'EQMA3B'],
    ['tgma3', 'TGMA3'],
  ])('stores the real code %s as %s with no warning', async (code, ticker) => {
    const result = await parseRows([row(WEG, 1, 'Ações Ordinárias', code)]);

    expect(result.ok && result.value.records.map((listing) => listing.id)).toEqual([ticker]);
    expect(result.ok && result.value.warningCount).toBe(0);
  });

  it('skips an empty code with no warning', async () => {
    const result = await parseRows([row(WEG, 1, 'Ações Ordinárias', '')]);

    expect(result.ok && result.value.records).toEqual([]);
    expect(result.ok && result.value.warningCount).toBe(0);
  });

  it('skips a security outside the classes with no warning, even with a malformed code', async () => {
    const result = await parseRows([row(WEG, 1, 'Debêntures', 'NÃO HÁ')]);

    expect(result.ok && result.value.records).toEqual([]);
    expect(result.ok && result.value.warningCount).toBe(0);
  });

  it('skips and counts a row whose CNPJ is invalid', async () => {
    const result = await parseRows([
      row('84.429.695/0001-99', 1, 'Ações Ordinárias', 'WEGE3'),
      row(WEG, 1, 'Ações Ordinárias', 'WEGE4'),
    ]);

    expect(result.ok && result.value.records.map((r) => r.id)).toEqual(['WEGE4']);
    expect(result.ok && result.value.warningCount).toBe(1);
  });
});

describe('FcaTickerParser layout', () => {
  it('REL-04 fails naming the missing column', async () => {
    const result = await parseRows([], HEADER.replace('Segmento', 'Outra'));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(`Layout do arquivo ${ENTRY} mudou: coluna Segmento ausente`);
  });

  it('REL-04 fails when the ZIP lacks the securities file', async () => {
    const zip = buildZip([{ name: 'outro.csv', data: Buffer.from('a;b\r\n') }]);
    const path = await writeTempFile('fca_cia_aberta_2026.zip', zip);

    const result = await new FcaTickerParser().parse(path);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo fca_cia_aberta_2026.zip mudou: coluna fca_cia_aberta_valor_mobiliario_<ANO>.csv ausente',
    );
  });

  it('UPL-07 returns the ZIP error for a damaged file', async () => {
    const path = await writeTempFile('fca_cia_aberta_2026.zip', 'não é um zip');

    const result = await new FcaTickerParser().parse(path);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('ZIP_CORRUPTED');
  });

  it('UPL-10 turns a bomb found while reading into an error', async () => {
    const csv = `${HEADER}\r\n${'x;'.repeat(5_000_000)}`;
    const zip = buildZip([{ name: ENTRY, data: Buffer.from(csv), declaredUncompressedSize: 1000 }]);
    const path = await writeTempFile('fca_cia_aberta_2026.zip', zip);

    const result = await new FcaTickerParser().parse(path);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('ZIP_BOMB');
  });
});
