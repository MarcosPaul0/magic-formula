import type { Decimal } from '@mf/shared-kernel';

const BYTE_ORDER_MARK = '﻿';
const SEPARATOR = ';';
const LINE_BREAK = '\r\n';

export const CSV_CONTENT_TYPE = 'text/csv; charset=utf-8';

/** Decimal com vírgula; arredondar só na exportação (clean-code). */
export function csvDecimal(value: Decimal, places: number): string {
  return value.toFixed(places).replace('.', ',');
}

/** `AAAA-MM-DD` vira `DD/MM/AAAA`. */
export function csvDate(value: string): string {
  const [year, month, day] = value.split('-');
  return `${day ?? ''}/${month ?? ''}/${year ?? ''}`;
}

/** RFC 4180: aspas em volta e aspas internas dobradas quando o campo tem `;`, `"` ou quebra. */
function escapeField(field: string): string {
  return /[;"\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field;
}

/** CSV que abre certo no Excel em pt-BR: BOM UTF-8, `;` e CRLF, inclusive depois da última linha. */
export function encodeCsv(lines: readonly (readonly string[])[]): Uint8Array {
  const text = lines.map((fields) => fields.map(escapeField).join(SEPARATOR)).join(LINE_BREAK);
  return new TextEncoder().encode(`${BYTE_ORDER_MARK}${text}${LINE_BREAK}`);
}
