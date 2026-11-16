import { inflateSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { LEGAL_DISCLAIMER } from '@mf/contracts';

import { aTranchePurchases } from '../../../../../test/builders/tranche-purchases.builder.js';
import { PdfTranchePurchasesExporter } from './pdf-tranche-purchases.exporter.js';

const STREAM_START = Buffer.from('stream\n');
const STREAM_END = Buffer.from('\nendstream');

/** Conteúdo de cada `stream ... endstream` do PDF, descomprimido quando é Flate. */
function contentStreams(pdf: Buffer): readonly string[] {
  const streams: string[] = [];
  let cursor = pdf.indexOf(STREAM_START);
  while (cursor !== -1) {
    const start = cursor + STREAM_START.length;
    const end = pdf.indexOf(STREAM_END, start);
    const raw = pdf.subarray(start, end);
    try {
      streams.push(inflateSync(raw).toString('latin1'));
    } catch {
      // Fluxo não comprimido (ou fonte embutida): lido como está.
      streams.push(raw.toString('latin1'));
    }
    cursor = pdf.indexOf(STREAM_START, end);
  }
  return streams;
}

/** O texto de cada operador `TJ`; a fonte padrão codifica em WinAnsi (windows-1252). */
function textRuns(pdf: Uint8Array): readonly string[] {
  const decoder = new TextDecoder('windows-1252');
  return contentStreams(Buffer.from(pdf)).flatMap((stream) =>
    [...stream.matchAll(/\[([^\]]*)\]\s*TJ/g)].map(([, operands = '']) => {
      const hex = [...operands.matchAll(/<([0-9a-fA-F]*)>/g)]
        .map(([, chunk = '']) => chunk)
        .join('');
      return decoder.decode(Buffer.from(hex, 'hex'));
    }),
  );
}

async function exportedRuns(): Promise<readonly string[]> {
  const { content } = await new PdfTranchePurchasesExporter().export(aTranchePurchases());
  return textRuns(content);
}

function normalized(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

describe('RF-EXP-02 PdfTranchePurchasesExporter', () => {
  it('EXP-03 writes a PDF named lote-<n>-<AAAA-MM-DD>.pdf with the reference session date', async () => {
    const file = await new PdfTranchePurchasesExporter().export(
      aTranchePurchases({ trancheNumber: 3 }),
    );

    expect(Buffer.from(file.content.subarray(0, 5)).toString('latin1')).toBe('%PDF-');
    expect(file.contentType).toBe('application/pdf');
    expect(file.fileName).toBe('lote-3-2026-12-30.pdf');
  });

  it('EXP-03 shows the tranche number and date and the reference session date', async () => {
    const runs = await exportedRuns();

    expect(runs).toContain('Lote 1 - data do lote: 04/01/2027');
    expect(runs).toContain('Data do pregão de referência: 30/12/2026');
  });

  it('EXP-03 shows the table with ticker, quantity, reference price and value per stock', async () => {
    const runs = await exportedRuns();

    const header = runs.indexOf('Ação');
    expect(runs.slice(header, header + 4)).toEqual([
      'Ação',
      'Quantidade',
      'Preço de referência',
      'Valor',
    ]);
    const weg = runs.indexOf('WEGE3');
    expect(runs.slice(weg, weg + 4)).toEqual(['WEGE3', '72', 'R$ 46,16', 'R$ 3.323,52']);
    const radl = runs.indexOf('RADL3');
    expect(runs.slice(radl, radl + 4)).toEqual(['RADL3', '1.250', 'R$ 13,33', 'R$ 16.663,37']);
  });

  it('EXP-03 shows the capital, the total and the cash leftover', async () => {
    const runs = await exportedRuns();

    expect(runs).toContain('Capital do lote: R$ 20.000,00');
    expect(runs).toContain('Total: R$ 19.986,89');
    expect(runs).toContain('Sobra de caixa: R$ 13,11');
  });

  it('EXP-03 writes the RNF-LEG-01 disclaimer word for word, with pt-BR accents intact', async () => {
    const runs = await exportedRuns();

    expect(normalized(runs.join(' '))).toContain(normalized(LEGAL_DISCLAIMER));
  });
});
