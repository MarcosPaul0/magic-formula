import ExcelJS from 'exceljs';

import { LEGAL_DISCLAIMER } from '@mf/contracts';

import type { RankingExportContent } from '../../application/ports/ranking-exporter.port.js';
import type {
  RankedCompanyReadModel,
  RankingSnapshotReadModel,
} from '../../application/read-models/ranking-snapshot.read-model.js';
import type {
  ScreeningParameterDescriptionReadModel,
  ScreeningParameterValue,
} from '../../application/read-models/screening-parameters.read-model.js';
import { type ExportCellType, RANKING_EXPORT_COLUMNS } from './ranking-export.columns.js';

const XLSX_CONTENT_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
/** Linha 1: aviso legal; linha 2 em branco; linha 3: cabeçalho (Assumptions, "Formato do XLSX"). */
const HEADER_ROW = 3;

const NUMBER_FORMATS: Readonly<Partial<Record<ExportCellType, string>>> = {
  money: '#,##0.00',
  percent: '0.00%',
  date: 'dd/mm/yyyy',
};

const SECTOR_LABELS: Readonly<Record<string, string>> = {
  FINANCIAL: 'Financeiro',
  UTILITIES: 'Utilidade Pública',
};

type CellValue = string | number | Date;

/** `AAAA-MM-DD` como data do Excel; o exceljs converte o instante UTC em número de série. */
function excelDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

/** Design, "Decimal → XLSX": `Number(decimal)` só aqui; a célula mostra 2 casas pelo formato. */
const CONVERTERS: Readonly<Record<ExportCellType, (value: string) => CellValue>> = {
  integer: Number,
  text: (value) => value,
  money: Number,
  percent: Number,
  date: excelDate,
};

function cellsOf(company: RankedCompanyReadModel): readonly (CellValue | null)[] {
  return RANKING_EXPORT_COLUMNS.map(({ type, valueOf }) => {
    const value = valueOf(company);
    return value === undefined ? null : CONVERTERS[type](value);
  });
}

function addRankingSheet(workbook: ExcelJS.Workbook, snapshot: RankingSnapshotReadModel): void {
  const sheet = workbook.addWorksheet('Ranking');
  sheet.getCell('A1').value = LEGAL_DISCLAIMER;
  sheet.getRow(HEADER_ROW).values = RANKING_EXPORT_COLUMNS.map(({ header }) => header);
  sheet.getRow(HEADER_ROW).font = { bold: true };
  RANKING_EXPORT_COLUMNS.forEach(({ type }, index) => {
    const format = NUMBER_FORMATS[type];
    if (format) sheet.getColumn(index + 1).numFmt = format;
  });
  // EXP-07: na ordem da posição final, mesmo que a leitura venha em outra ordem.
  [...snapshot.companies]
    .sort((left, right) => left.finalPosition - right.finalPosition)
    .forEach((company, index) => {
      sheet.getRow(HEADER_ROW + 1 + index).values = [...cellsOf(company)];
    });
}

function parameterValue(value: ScreeningParameterValue): CellValue {
  if (typeof value === 'boolean') return value ? 'Ligado' : 'Desligado';
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number(value);
  if (value.length === 0) return 'Nenhum';
  return value.map((sector) => SECTOR_LABELS[sector] ?? sector).join(', ');
}

function parameterRow(
  description: ScreeningParameterDescriptionReadModel,
  snapshot: RankingSnapshotReadModel,
): readonly CellValue[] {
  return [description.label, parameterValue(snapshot.parameters.values[description.name])];
}

/** EXP-05: data-base, versão do algoritmo e cada parâmetro do snapshot. */
function addParametersSheet(workbook: ExcelJS.Workbook, snapshot: RankingSnapshotReadModel): void {
  const sheet = workbook.addWorksheet('Parâmetros');
  sheet.getCell('A1').value = LEGAL_DISCLAIMER;
  sheet.getRow(HEADER_ROW).values = ['Parâmetro', 'Valor'];
  sheet.getRow(HEADER_ROW).font = { bold: true };
  const rows: readonly (readonly CellValue[])[] = [
    ['Data-base', excelDate(snapshot.asOf)],
    ['Versão do algoritmo', snapshot.algorithmVersion],
    ...snapshot.parameters.parameters.map((description) => parameterRow(description, snapshot)),
  ];
  rows.forEach((row, index) => {
    sheet.getRow(HEADER_ROW + 1 + index).values = [...row];
  });
  sheet.getCell(`B${String(HEADER_ROW + 1)}`).numFmt = NUMBER_FORMATS.date ?? '';
}

/** RF-EXP-01: planilha com números editáveis e o aviso legal nas duas abas (EXP-05, EXP-06). */
export class XlsxRankingExporter {
  async export(snapshot: RankingSnapshotReadModel): Promise<RankingExportContent> {
    const workbook = new ExcelJS.Workbook();
    addRankingSheet(workbook, snapshot);
    addParametersSheet(workbook, snapshot);
    const buffer = await workbook.xlsx.writeBuffer();
    return { contentType: XLSX_CONTENT_TYPE, content: new Uint8Array(buffer) };
  }
}
