import { Decimal, type LocalDate } from '@mf/shared-kernel';

import type {
  StatementFigureLine,
  StatementFigureName,
  StatementFigureSource,
} from '../../../domain/value-objects/statement-facts.vo.js';
import type {
  StatementPeriodOrder,
  StatementScope,
} from '../../../domain/value-objects/statement-line.vo.js';
import { isLeaseAccount } from './cvm-account-codes.js';

export interface CvmStatementRow {
  readonly scope: StatementScope;
  readonly accountCode: string;
  readonly periodOrder: StatementPeriodOrder;
  readonly periodStart: LocalDate;
  readonly periodEnd: LocalDate;
  readonly description: string;
  readonly value: Decimal;
}

/** 03 §2.1 a §2.4. Contas guardadas sem cálculo na E2 (`1`, `1.02.04`, `3.11`...) não entram. */
const FIGURE_BY_ACCOUNT: ReadonlyMap<string, StatementFigureName> = new Map([
  ['3.05', 'ebit'],
  ['1.01', 'currentAssets'],
  ['1.01.01', 'cash'],
  ['1.01.02', 'financialInvestments'],
  ['2.01', 'currentLiabilities'],
  ['2.01.04', 'currentLoans'],
  ['2.02.01', 'nonCurrentLoans'],
  ['1.02.03', 'fixedAssets'],
  ['2.03', 'equity'],
  ['2.03.09', 'minorityInterest'],
]);

function toSource(row: CvmStatementRow): StatementFigureSource {
  return { accountCode: row.accountCode, description: row.description, value: row.value };
}

function toFigureLine(row: CvmStatementRow, figure: StatementFigureName): StatementFigureLine {
  return {
    scope: row.scope,
    figure,
    periodOrder: row.periodOrder,
    periodStart: row.periodStart,
    periodEnd: row.periodEnd,
    value: row.value,
    sources: [toSource(row)],
  };
}

function periodKey(row: CvmStatementRow): string {
  return [row.scope, row.periodOrder, row.periodStart, row.periodEnd].join('|');
}

/** IND-14: somar a conta e a subconta contaria o arrendamento duas vezes. */
function leaseLeaves(rows: readonly CvmStatementRow[]): readonly CvmStatementRow[] {
  return rows.filter(
    (row) => !rows.some((other) => other.accountCode.startsWith(`${row.accountCode}.`)),
  );
}

function leaseLiabilityLines(rows: readonly CvmStatementRow[]): readonly StatementFigureLine[] {
  const rowsByPeriod = new Map<string, CvmStatementRow[]>();
  for (const row of rows.filter((item) => isLeaseAccount(item.accountCode, item.description))) {
    rowsByPeriod.set(periodKey(row), [...(rowsByPeriod.get(periodKey(row)) ?? []), row]);
  }
  return [...rowsByPeriod.values()].flatMap((periodRows) => {
    const [firstRow] = periodRows;
    if (!firstRow) return [];
    const leaves = leaseLeaves(periodRows);
    const total = leaves.reduce((sum, row) => sum.plus(row.value), Decimal.ZERO);
    return [
      {
        ...toFigureLine(firstRow, 'leaseLiabilities'),
        value: total,
        sources: leaves.map(toSource),
      },
    ];
  });
}

/** ACL: conta CVM → nome de negócio. Códigos de conta não passam daqui. */
export function translateStatementFigures(
  rows: readonly CvmStatementRow[],
): readonly StatementFigureLine[] {
  const namedLines = rows.flatMap((row) => {
    const figure = FIGURE_BY_ACCOUNT.get(row.accountCode);
    return figure ? [toFigureLine(row, figure)] : [];
  });
  return [...namedLines, ...leaseLiabilityLines(rows)];
}
