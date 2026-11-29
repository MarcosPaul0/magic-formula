import { describe, expect, it } from 'vitest';

import { LEGAL_DISCLAIMER } from '@mf/contracts';

import {
  anExportedCompany,
  anExportedSnapshot,
} from '../../../../../test/builders/exported-ranking.builder.js';
import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import type { RankingSnapshotReadModel } from '../../application/read-models/ranking-snapshot.read-model.js';
import { CsvRankingExporter } from './csv-ranking.exporter.js';

const BOM_BYTES = [0xef, 0xbb, 0xbf];

async function exportedText(snapshot: RankingSnapshotReadModel): Promise<string> {
  const { content } = await new CsvRankingExporter().export(snapshot);
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(content);
}

async function exportedLines(snapshot: RankingSnapshotReadModel): Promise<readonly string[]> {
  const text = await exportedText(snapshot);
  return text.replace(/^\uFEFF/, '').split('\r\n');
}

const WEG = anExportedCompany({
  ticker: 'WEGE3',
  finalPosition: 1,
  name: 'WEG SA',
  sector: 'Bens Industriais',
  returnOnCapital: decimal('0.166666'),
  earningsYield: decimal('0.03'),
  markers: ['resultado_recente', 'preco_estimado'],
  isTopRanked: true,
});

describe('RF-EXP-01 CsvRankingExporter', () => {
  it('EXP-06 writes the RNF-LEG-01 disclaimer word for word on the first line', async () => {
    const snapshot = anExportedSnapshot(WEG);

    const [first] = await exportedLines(snapshot);

    expect(first).toBe(LEGAL_DISCLAIMER);
  });

  it('EXP-03 writes every table column, the Top 30 badge and the summary memory in the header', async () => {
    const snapshot = anExportedSnapshot(WEG);

    const [, header] = await exportedLines(snapshot);

    expect(header?.split(';')).toEqual([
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
  });

  it('EXP-03 writes the row values with the balance-sheet statement and the summed fixed assets', async () => {
    const snapshot = anExportedSnapshot(WEG);

    const [, , row] = await exportedLines(snapshot);

    expect(row?.split(';')).toEqual([
      '1',
      'WEGE3',
      'WEG SA',
      'Bens Industriais',
      '16,67',
      '3,00',
      '1',
      '1',
      '2',
      '1',
      '10040,00',
      '2000000,00',
      'resultado_recente, preco_estimado',
      'Sim',
      '300,00',
      '490,00',
      '510,25',
      '1000,00',
      '-40,00',
      '10000,00',
      '30/06/2026',
      '2',
      '20/08/2026',
    ]);
  });

  it('EXP-03 marks a row outside the Top 30 and leaves an unknown sector empty', async () => {
    const outside = anExportedCompany({ sector: undefined, isTopRanked: false, markers: [] });

    const [, , row] = await exportedLines(anExportedSnapshot(outside));

    const fields = row?.split(';') ?? [];
    expect(fields[3]).toBe('');
    expect(fields[12]).toBe('');
    expect(fields[13]).toBe('Não');
  });

  it('EXP-04 writes UTF-8 with a byte order mark, CRLF line breaks and nothing after the rows', async () => {
    const snapshot = anExportedSnapshot(WEG);

    const { content, contentType } = await new CsvRankingExporter().export(snapshot);
    const text = await exportedText(snapshot);

    expect([...content.slice(0, 3)]).toEqual(BOM_BYTES);
    expect(contentType).toBe('text/csv; charset=utf-8');
    expect(text.endsWith('\r\n')).toBe(true);
    expect(text.split('\r\n')).toHaveLength(4);
    expect(text).toContain('Posição final;Ticker;Nome');
  });

  it('EXP-04 writes percentages and amounts with a decimal comma and two places, and dates as DD/MM/AAAA', async () => {
    const snapshot = anExportedSnapshot(WEG);

    const [, , row] = await exportedLines(snapshot);

    const fields = row?.split(';') ?? [];
    expect([fields[4], fields[5], fields[16], fields[20]]).toEqual([
      '16,67',
      '3,00',
      '510,25',
      '30/06/2026',
    ]);
  });

  it('EXP-04 quotes a field with a semicolon or quotes and doubles the inner quotes', async () => {
    const quoted = anExportedCompany({ name: 'Empresa "Alfa"; Holding' });

    const [, , row] = await exportedLines(anExportedSnapshot(quoted));

    expect(row).toContain(';"Empresa ""Alfa""; Holding";');
  });

  it('EXP-07 writes the rows in final position order even when read out of order', async () => {
    const snapshot = anExportedSnapshot(
      anExportedCompany({ ticker: 'RADL3', finalPosition: 3 }),
      anExportedCompany({ ticker: 'WEGE3', finalPosition: 1 }),
      anExportedCompany({ ticker: 'VALE3', finalPosition: 2 }),
    );

    const lines = await exportedLines(snapshot);

    const rows = lines.slice(2).filter((line) => line !== '');
    expect(rows.map((line) => line.split(';').slice(0, 2))).toEqual([
      ['1', 'WEGE3'],
      ['2', 'VALE3'],
      ['3', 'RADL3'],
    ]);
  });
});
