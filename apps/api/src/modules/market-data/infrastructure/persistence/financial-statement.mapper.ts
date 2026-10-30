import { Cnpj, LocalDate } from '@mf/shared-kernel';

import { FinancialStatement } from '../../domain/model/financial-statement.aggregate.js';
import type { StatementLine } from '../../domain/value-objects/statement-line.vo.js';
import type { SqlValue, UpsertTarget } from './batched-upsert.js';

export interface StatementHeaderRow {
  readonly cnpj: string;
  readonly referenceDate: string;
  readonly version: number;
  readonly type: string;
  readonly receivedAt: string;
  readonly link: string;
  readonly isCurrent: boolean;
  readonly cvmCode: string;
}

const STATEMENT_KEY_COLUMNS = ['cnpj', 'reference_date', 'version', 'type'];

function statementKeyValues(statement: FinancialStatement): readonly SqlValue[] {
  return [
    statement.cnpj.value,
    statement.referenceDate.toString(),
    statement.version,
    statement.type,
  ];
}

export const STATEMENT_TARGET: UpsertTarget<FinancialStatement> = {
  table: 'market_data_financial_statement',
  columns: [...STATEMENT_KEY_COLUMNS, 'received_at', 'link', 'is_current', 'cvm_code'],
  keyColumns: STATEMENT_KEY_COLUMNS,
  toValues: (statement) => [
    ...statementKeyValues(statement),
    statement.receivedAt.toString(),
    statement.link,
    statement.isCurrent ? 1 : 0,
    statement.cvmCode,
  ],
};

interface OwnedLine {
  readonly statement: FinancialStatement;
  readonly line: StatementLine;
}

const LINE_KEY_COLUMNS = [
  ...STATEMENT_KEY_COLUMNS,
  'scope',
  'account_code',
  'period_order',
  'period_start',
  'period_end',
];

export const STATEMENT_LINE_TARGET: UpsertTarget<OwnedLine> = {
  table: 'market_data_statement_line',
  columns: [...LINE_KEY_COLUMNS, 'description', 'value'],
  keyColumns: LINE_KEY_COLUMNS,
  toValues: ({ statement, line }) => [
    ...statementKeyValues(statement),
    line.scope,
    line.accountCode,
    line.periodOrder,
    line.periodStart.toString(),
    line.periodEnd.toString(),
    line.description,
    line.value.toString(),
  ],
};

export const SHARE_COUNT_TARGET: UpsertTarget<FinancialStatement> = {
  table: 'market_data_share_count',
  columns: [
    ...STATEMENT_KEY_COLUMNS,
    'common_paid_in',
    'preferred_paid_in',
    'common_treasury',
    'preferred_treasury',
  ],
  keyColumns: STATEMENT_KEY_COLUMNS,
  toValues: (statement) => [
    ...statementKeyValues(statement),
    statement.shareCount?.commonPaidIn.toString() ?? null,
    statement.shareCount?.preferredPaidIn.toString() ?? null,
    statement.shareCount?.commonTreasury.toString() ?? null,
    statement.shareCount?.preferredTreasury.toString() ?? null,
  ],
};

export function linesOf(statement: FinancialStatement): readonly OwnedLine[] {
  return statement.lines.map((line) => ({ statement, line }));
}

function storedCnpj(value: string): Cnpj {
  const cnpj = Cnpj.create(value);
  if (!cnpj.ok) throw cnpj.error;
  return cnpj.value;
}

function storedDate(value: string): LocalDate {
  const date = LocalDate.parse(value);
  if (!date.ok) throw date.error;
  return date.value;
}

function storedType(value: string): 'QUARTERLY' | 'ANNUAL' {
  if (value === 'QUARTERLY' || value === 'ANNUAL') return value;
  throw new RangeError(`Tipo de demonstração desconhecido na base: ${value}`);
}

/** Só o cabeçalho: `saveAll` nunca apaga, então a versão restaurada não perde linhas guardadas. */
export function toStatementHeader(row: StatementHeaderRow): FinancialStatement {
  return FinancialStatement.restore(
    {
      cnpj: storedCnpj(row.cnpj),
      referenceDate: storedDate(row.referenceDate),
      version: row.version,
      type: storedType(row.type),
      receivedAt: storedDate(row.receivedAt),
      link: row.link,
      cvmCode: row.cvmCode,
      lines: [],
      shareCount: undefined,
    },
    row.isCurrent,
  );
}
