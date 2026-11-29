import { describe, expect, it } from 'vitest';

import { LEGAL_DISCLAIMER } from '@mf/contracts';

import { aTranchePurchases } from '../../../../../test/builders/tranche-purchases.builder.js';
import { CsvTranchePurchasesExporter } from './csv-tranche-purchases.exporter.js';

const BOM_BYTES = [0xef, 0xbb, 0xbf];

async function exportedLines(): Promise<readonly string[]> {
  const { content } = await new CsvTranchePurchasesExporter().export(aTranchePurchases());
  const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(content);
  return text.replace(/^\uFEFF/, '').split('\r\n');
}

describe('RF-EXP-02 CsvTranchePurchasesExporter', () => {
  it('EXP-02 writes UTF-8 with a byte order mark', async () => {
    const { content, contentType } = await new CsvTranchePurchasesExporter().export(
      aTranchePurchases(),
    );

    expect([...content.slice(0, 3)]).toEqual(BOM_BYTES);
    expect(contentType).toBe('text/csv; charset=utf-8');
  });

  it('EXP-02 writes the RNF-LEG-01 disclaimer word for word on the first line', async () => {
    const [first] = await exportedLines();

    expect(first).toBe(LEGAL_DISCLAIMER);
  });

  it('EXP-02 writes the header and one row per stock with ; decimal comma and DD/MM/AAAA', async () => {
    const lines = await exportedLines();

    expect(lines.slice(1)).toEqual([
      'Ticker;Quantidade;Preço de referência (R$);Data do pregão;Valor (R$)',
      'WEGE3;72;46,16;30/12/2026;3323,52',
      'RADL3;1250;13,33;29/12/2026;16663,37',
      '',
    ]);
  });

  it('EXP-01 names the file lote-<n>-<AAAA-MM-DD>.csv with the reference session date', async () => {
    const { fileName } = await new CsvTranchePurchasesExporter().export(
      aTranchePurchases({ trancheNumber: 3 }),
    );

    expect(fileName).toBe('lote-3-2026-12-30.csv');
  });
});
