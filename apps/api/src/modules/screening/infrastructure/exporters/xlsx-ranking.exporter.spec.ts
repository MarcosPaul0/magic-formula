import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';

import { LEGAL_DISCLAIMER } from '@mf/contracts';

import {
  anExportedCompany,
  anExportedSnapshot,
} from '../../../../../test/builders/exported-ranking.builder.js';
import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import type { RankingSnapshotReadModel } from '../../application/read-models/ranking-snapshot.read-model.js';
import { XlsxRankingExporter } from './xlsx-ranking.exporter.js';

async function exportedWorkbook(snapshot: RankingSnapshotReadModel): Promise<ExcelJS.Workbook> {
  const { content } = await new XlsxRankingExporter().export(snapshot);
  const workbook = new ExcelJS.Workbook();
  // A tipagem do exceljs chama de `Buffer` um `ArrayBuffer`.
  await workbook.xlsx.load(new Uint8Array(content).buffer);
  return workbook;
}

function sheetOf(workbook: ExcelJS.Workbook, name: string): ExcelJS.Worksheet {
  const sheet = workbook.getWorksheet(name);
  if (!sheet) throw new Error(`aba ${name} ausente`);
  return sheet;
}

function rowValues(sheet: ExcelJS.Worksheet, row: number): readonly unknown[] {
  const values = sheet.getRow(row).values;
  // O exceljs devolve a linha com índice 1 na primeira coluna.
  return Array.isArray(values) ? values.slice(1) : [];
}

const WEG = anExportedCompany({
  ticker: 'WEGE3',
  finalPosition: 1,
  name: 'WEG SA',
  sector: 'Bens Industriais',
  returnOnCapital: decimal('0.166666'),
  earningsYield: decimal('0.03'),
  markers: ['resultado_recente'],
  isTopRanked: true,
});

describe('RF-EXP-01 XlsxRankingExporter', () => {
  it('EXP-05 writes the "Ranking" and "Parâmetros" sheets as an xlsx file', async () => {
    const { contentType } = await new XlsxRankingExporter().export(anExportedSnapshot(WEG));

    const workbook = await exportedWorkbook(anExportedSnapshot(WEG));

    expect(workbook.worksheets.map(({ name }) => name)).toEqual(['Ranking', 'Parâmetros']);
    expect(contentType).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  });

  it('EXP-06 writes the RNF-LEG-01 disclaimer word for word on the first row of both sheets', async () => {
    const workbook = await exportedWorkbook(anExportedSnapshot(WEG));

    const ranking = sheetOf(workbook, 'Ranking').getCell('A1').value;
    const parameters = sheetOf(workbook, 'Parâmetros').getCell('A1').value;

    expect(ranking).toBe(LEGAL_DISCLAIMER);
    expect(parameters).toBe(LEGAL_DISCLAIMER);
  });

  it('EXP-05 writes the header on row 3 and the rows below it with numbers kept as numbers', async () => {
    const sheet = sheetOf(await exportedWorkbook(anExportedSnapshot(WEG)), 'Ranking');

    const header = rowValues(sheet, 3);
    const row = rowValues(sheet, 4);

    expect(header).toEqual([
      'Posição final',
      'Ticker',
      'Nome',
      'Setor',
      'ROC (%)',
      'EY (%)',
      'Posição ROC',
      'Posição EY',
      'Pontuação combinada',
      'Decil',
      'Valor de mercado (R$)',
      'Liquidez média diária (R$)',
      'Marcações',
      'Top 30',
      'EBIT LTM (R$)',
      'CGL (R$)',
      'Imobilizado (R$)',
      'Capital tangível (R$)',
      'Dívida líquida (R$)',
      'EV (R$)',
      'Data de referência',
      'Versão',
      'Data de entrega',
    ]);
    expect(row).toEqual([
      1,
      'WEGE3',
      'WEG SA',
      'Bens Industriais',
      0.166666,
      0.03,
      1,
      1,
      2,
      1,
      10040,
      2000000,
      'resultado_recente',
      'Sim',
      300,
      490,
      510.254,
      1000,
      -40,
      10000,
      new Date('2026-06-30T00:00:00.000Z'),
      2,
      new Date('2026-08-20T00:00:00.000Z'),
    ]);
  });

  it('EXP-05 formats percentages as 0.00%, money with two places and dates as dd/mm/yyyy', async () => {
    const sheet = sheetOf(await exportedWorkbook(anExportedSnapshot(WEG)), 'Ranking');

    const formats = ['E4', 'F4', 'K4', 'Q4', 'U4', 'W4'].map((cell) => sheet.getCell(cell).numFmt);

    expect(formats).toEqual(['0.00%', '0.00%', '#,##0.00', '#,##0.00', 'dd/mm/yyyy', 'dd/mm/yyyy']);
  });

  it('EXP-05 writes the as-of date, the algorithm version and every snapshot parameter', async () => {
    const sheet = sheetOf(await exportedWorkbook(anExportedSnapshot(WEG)), 'Parâmetros');

    const rows = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((row) =>
      rowValues(sheet, row),
    );

    expect(rows).toEqual([
      ['Parâmetro', 'Valor'],
      ['Data-base', new Date('2026-10-30T00:00:00.000Z')],
      ['Versão do algoritmo', '1.0.0'],
      ['Liquidez mínima diária', 1000000],
      ['Janela de liquidez', 42],
      ['Valor de mercado mínimo', 1000000000],
      ['Idade máxima do balanço', 200],
      ['Dias de resultado recente', 7],
      ['Bloquear compra com resultado recente', 'Ligado'],
      ['Zerar capital de giro negativo', 'Ligado'],
      ['Incluir arrendamento na dívida', 'Desligado'],
      ['Incluir minoritários no EV', 'Desligado'],
      ['Pregões sem negócio', 5],
      ['Excluir recuperação judicial', 'Ligado'],
      ['Setores excluídos', 'Financeiro, Utilidade Pública'],
    ]);
  });

  it('EXP-07 writes the rows in final position order even when read out of order', async () => {
    const snapshot = anExportedSnapshot(
      anExportedCompany({ ticker: 'VALE3', finalPosition: 2 }),
      anExportedCompany({ ticker: 'WEGE3', finalPosition: 1 }),
    );

    const sheet = sheetOf(await exportedWorkbook(snapshot), 'Ranking');

    expect([rowValues(sheet, 4).slice(0, 2), rowValues(sheet, 5).slice(0, 2)]).toEqual([
      [1, 'WEGE3'],
      [2, 'VALE3'],
    ]);
  });
});
