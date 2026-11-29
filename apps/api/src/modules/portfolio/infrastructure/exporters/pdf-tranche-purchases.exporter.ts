import PDFDocument from 'pdfkit';

import { LEGAL_DISCLAIMER } from '@mf/contracts';
import { Decimal } from '@mf/shared-kernel';

import type {
  ExportedFile,
  TranchePurchasesExporter,
} from '../../application/ports/tranche-purchases-exporter.port.js';
import type {
  TranchePurchaseItemReadModel,
  TranchePurchasesReadModel,
} from '../../application/read-models/tranche-purchases.read-model.js';

const PDF_CONTENT_TYPE = 'application/pdf';
const MONEY_PLACES = 2;
const MARGIN = 50;
const ROW_HEIGHT = 18;
const REGULAR = 'Helvetica';
const BOLD = 'Helvetica-Bold';

interface Column {
  readonly header: string;
  readonly width: number;
  readonly align: 'left' | 'right';
  readonly valueOf: (item: TranchePurchaseItemReadModel) => string;
}

function storedDecimal(value: string): Decimal {
  const decimal = Decimal.fromString(value);
  if (!decimal.ok) throw decimal.error;
  return decimal.value;
}

/** Milhar com ponto, como no pt-BR. */
function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** `R$ 1.234,56`; arredondar só na exportação (clean-code). */
function money(value: string): string {
  const [integer = '0', fraction = ''] = storedDecimal(value).toFixed(MONEY_PLACES).split('.');
  return `R$ ${groupThousands(integer)},${fraction}`;
}

/** `AAAA-MM-DD` vira `DD/MM/AAAA`. */
function date(value: string): string {
  const [year, month, day] = value.split('-');
  return `${day ?? ''}/${month ?? ''}/${year ?? ''}`;
}

const COLUMNS: readonly Column[] = [
  { header: 'Ação', width: 135, align: 'left', valueOf: (item) => item.ticker },
  {
    header: 'Quantidade',
    width: 100,
    align: 'right',
    valueOf: (item) => groupThousands(String(item.quantity)),
  },
  {
    header: 'Preço de referência',
    width: 130,
    align: 'right',
    valueOf: (item) => money(item.referencePrice),
  },
  { header: 'Valor', width: 130, align: 'right', valueOf: (item) => money(item.value) },
];

function writeRow(doc: PDFKit.PDFDocument, cells: readonly string[]): void {
  const y = doc.y;
  let x = MARGIN;
  COLUMNS.forEach((column, index) => {
    doc.text(cells[index] ?? '', x, y, { width: column.width, align: column.align });
    x += column.width;
  });
  doc.x = MARGIN;
  doc.y = y + ROW_HEIGHT;
}

function writeHeading(doc: PDFKit.PDFDocument, purchases: TranchePurchasesReadModel): void {
  doc.font(BOLD).fontSize(16).text('Lista de compras');
  doc.moveDown(0.5).font(REGULAR).fontSize(11);
  doc.text(
    `Lote ${String(purchases.trancheNumber)} - data do lote: ${date(purchases.trancheDate)}`,
  );
  doc.text(`Data do pregão de referência: ${date(purchases.referenceSessionDate)}`);
  doc.moveDown();
}

function writeTable(doc: PDFKit.PDFDocument, purchases: TranchePurchasesReadModel): void {
  doc.font(BOLD).fontSize(10);
  writeRow(
    doc,
    COLUMNS.map((column) => column.header),
  );
  doc.font(REGULAR);
  for (const item of purchases.items)
    writeRow(
      doc,
      COLUMNS.map((column) => column.valueOf(item)),
    );
  doc.moveDown();
}

function writeSummary(doc: PDFKit.PDFDocument, purchases: TranchePurchasesReadModel): void {
  doc.fontSize(11);
  doc.text(`Capital do lote: ${money(purchases.capital)}`);
  doc.text(`Total: ${money(purchases.total)}`);
  // REC-05: o que sobra do capital do lote depois das compras.
  doc.text(`Sobra de caixa: ${money(purchases.leftover)}`);
  doc.moveDown(2);
}

/** Reúne os pedaços que o pdfkit escreve até o fim do documento. */
function collect(doc: PDFKit.PDFDocument): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => {
      resolve(new Uint8Array(Buffer.concat(chunks)));
    });
    doc.on('error', reject);
  });
}

/**
 * RF-EXP-02: a lista de compras em A4 com a fonte padrão Helvetica, cuja codificação WinAnsi cobre
 * os acentos do pt-BR (design, Risks); termina com o aviso legal de RNF-LEG-01.
 */
export class PdfTranchePurchasesExporter implements TranchePurchasesExporter {
  async export(purchases: TranchePurchasesReadModel): Promise<ExportedFile> {
    const doc = new PDFDocument({ size: 'A4', margin: MARGIN });
    const content = collect(doc);
    writeHeading(doc, purchases);
    writeTable(doc, purchases);
    writeSummary(doc, purchases);
    doc.font(REGULAR).fontSize(8).text(LEGAL_DISCLAIMER, { align: 'left' });
    doc.end();
    return {
      contentType: PDF_CONTENT_TYPE,
      fileName: `lote-${String(purchases.trancheNumber)}-${purchases.referenceSessionDate}.pdf`,
      content: await content,
    };
  }
}
