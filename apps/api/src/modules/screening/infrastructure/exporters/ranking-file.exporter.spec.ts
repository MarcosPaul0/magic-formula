import { describe, expect, it } from 'vitest';

import {
  anExportedCompany,
  anExportedSnapshot,
} from '../../../../../test/builders/exported-ranking.builder.js';
import { CsvRankingExporter } from './csv-ranking.exporter.js';
import { RankingFileExporter } from './ranking-file.exporter.js';
import { XlsxRankingExporter } from './xlsx-ranking.exporter.js';

describe('RF-EXP-01 RankingFileExporter', () => {
  const exporter = new RankingFileExporter({
    csv: new CsvRankingExporter(),
    xlsx: new XlsxRankingExporter(),
  });

  it('EXP-01 writes a CSV file for the csv format', async () => {
    const file = await exporter.export(anExportedSnapshot(anExportedCompany()), 'csv');

    expect(file.contentType).toBe('text/csv; charset=utf-8');
  });

  it('EXP-02 writes an XLSX file for the xlsx format', async () => {
    const file = await exporter.export(anExportedSnapshot(anExportedCompany()), 'xlsx');

    expect(file.contentType).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    // Todo .xlsx é um ZIP: começa com "PK".
    expect([...file.content.slice(0, 2)]).toEqual([0x50, 0x4b]);
  });
});
