import { LEGAL_DISCLAIMER } from '@mf/contracts';
import { Decimal } from '@mf/shared-kernel';

import type { RankingExportContent } from '../../application/ports/ranking-exporter.port.js';
import type {
  RankedCompanyReadModel,
  RankingSnapshotReadModel,
} from '../../application/read-models/ranking-snapshot.read-model.js';
import { type ExportCellType, RANKING_EXPORT_COLUMNS } from './ranking-export.columns.js';

const BYTE_ORDER_MARK = '\uFEFF';
const SEPARATOR = ';';
const LINE_BREAK = '\r\n';
const MONEY_PLACES = 2;
const PERCENT_PLACES = 2;
const ONE_HUNDRED = Decimal.fromInteger(100);

function storedDecimal(value: string): Decimal {
  const decimal = Decimal.fromString(value);
  if (!decimal.ok) throw decimal.error;
  return decimal.value;
}

/** EXP-04: decimal com vírgula; arredondar só aqui, na exportação (clean-code). */
function decimalText(value: Decimal, places: number): string {
  return value.toFixed(places).replace('.', ',');
}

/** EXP-04: `AAAA-MM-DD` vira `DD/MM/AAAA`. */
function dateText(value: string): string {
  const [year, month, day] = value.split('-');
  return `${day ?? ''}/${month ?? ''}/${year ?? ''}`;
}

const FORMATTERS: Readonly<Record<ExportCellType, (value: string) => string>> = {
  integer: (value) => value,
  text: (value) => value,
  money: (value) => decimalText(storedDecimal(value), MONEY_PLACES),
  // EXP-04: a fração 0,1667 vira o número 16,67.
  percent: (value) => decimalText(storedDecimal(value).times(ONE_HUNDRED), PERCENT_PLACES),
  date: dateText,
};

/** RFC 4180: aspas em volta e aspas internas dobradas quando o campo tem `;`, `"` ou quebra. */
function escapeField(field: string): string {
  return /[;"\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field;
}

function companyFields(company: RankedCompanyReadModel): readonly string[] {
  return RANKING_EXPORT_COLUMNS.map(({ type, valueOf }) => {
    const value = valueOf(company);
    return value === undefined ? '' : FORMATTERS[type](value);
  });
}

function line(fields: readonly string[]): string {
  return fields.map(escapeField).join(SEPARATOR);
}

/** RF-EXP-01: CSV que abre certo no Excel em pt-BR (EXP-04), com o aviso legal na 1ª linha. */
export class CsvRankingExporter {
  export(snapshot: RankingSnapshotReadModel): Promise<RankingExportContent> {
    // EXP-07: na ordem da posição final, mesmo que a leitura venha em outra ordem.
    const companies = [...snapshot.companies].sort(
      (left, right) => left.finalPosition - right.finalPosition,
    );
    const lines = [
      line([LEGAL_DISCLAIMER]),
      line(RANKING_EXPORT_COLUMNS.map(({ header }) => header)),
      ...companies.map((company) => line(companyFields(company))),
    ];
    const text = `${BYTE_ORDER_MARK}${lines.join(LINE_BREAK)}${LINE_BREAK}`;
    return Promise.resolve({
      contentType: 'text/csv; charset=utf-8',
      content: new TextEncoder().encode(text),
    });
  }
}
