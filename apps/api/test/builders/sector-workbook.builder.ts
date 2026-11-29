import ExcelJS from 'exceljs';

export const SECTOR_HEADER_ROW = [
  'SETOR ECONÔMICO',
  'SUBSETOR',
  'SEGMENTO',
  'NOME DE PREGÃO',
  'CÓDIGO',
  'SEGMENTO DE NEGOCIAÇÃO',
] as const;

/** Planilha XLSX mínima. Como na real, a primeira coluna fica vazia e a tabela começa na B. */
export async function buildSectorWorkbook(rows: readonly (readonly string[])[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Planilha');
  for (const row of rows) sheet.addRow(['', ...row]);
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
