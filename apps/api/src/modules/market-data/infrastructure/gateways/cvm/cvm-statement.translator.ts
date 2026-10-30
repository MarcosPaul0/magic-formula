import { Decimal, err, LocalDate, ok, type Result } from '@mf/shared-kernel';

import { FileLayoutChangedError } from '../../../domain/errors/file-layout-changed.error.js';
import { UnsupportedStatementValueError } from '../../../domain/errors/unsupported-statement-value.error.js';
import { ShareCount } from '../../../domain/value-objects/share-count.vo.js';
import {
  StatementLine,
  type StatementPeriodOrder,
  type StatementScope,
} from '../../../domain/value-objects/statement-line.vo.js';
import { isRetainedAccount } from './cvm-account-codes.js';
import type { CsvRow } from './cvm-csv.reader.js';

/** 02 §1: os arquivos da CVM são sempre em reais. */
const SUPPORTED_CURRENCY = 'REAL';
const PERIOD_ORDER_BY_CVM_VALUE: Readonly<Record<string, StatementPeriodOrder>> = {
  ÚLTIMO: 'LATEST',
  PENÚLTIMO: 'PREVIOUS',
};
const THOUSAND = Decimal.fromInteger(1000);

export type StatementKind = 'INCOME' | 'BALANCE_SHEET';

export interface LineContext {
  readonly fileName: string;
  readonly scope: StatementScope;
  readonly kind: StatementKind;
}

function scaleFactorOf(context: LineContext, scale: string): Result<Decimal> {
  if (scale === 'MIL') return ok(THOUSAND);
  if (scale === 'UNIDADE') return ok(Decimal.fromInteger(1));
  return err(new UnsupportedStatementValueError(context.fileName, 'ESCALA_MOEDA', scale));
}

export function readDate(row: CsvRow, column: string, fileName: string): Result<LocalDate> {
  const date = LocalDate.parse(row(column));
  return date.ok ? date : err(FileLayoutChangedError.invalidField(fileName, column));
}

export function readDecimal(row: CsvRow, column: string, fileName: string): Result<Decimal> {
  const value = Decimal.fromString(row(column));
  return value.ok ? value : err(FileLayoutChangedError.invalidField(fileName, column));
}

function readPeriodOrder(row: CsvRow, fileName: string): Result<StatementPeriodOrder> {
  const order = PERIOD_ORDER_BY_CVM_VALUE[row('ORDEM_EXERC')];
  return order ? ok(order) : err(FileLayoutChangedError.invalidField(fileName, 'ORDEM_EXERC'));
}

/** BPA e BPP não têm início de período: `start = end`, porque a chave da linha não aceita nulo. */
function readPeriodStart(row: CsvRow, context: LineContext): Result<LocalDate> {
  const column = context.kind === 'INCOME' ? 'DT_INI_EXERC' : 'DT_FIM_EXERC';
  return readDate(row, column, context.fileName);
}

/** STM-11: vale para toda linha, mesmo de conta que não será guardada. */
export function readScaleFactor(row: CsvRow, context: LineContext): Result<Decimal> {
  const currency = row('MOEDA');
  if (currency !== SUPPORTED_CURRENCY) {
    return err(new UnsupportedStatementValueError(context.fileName, 'MOEDA', currency));
  }
  return scaleFactorOf(context, row('ESCALA_MOEDA'));
}

/** `undefined` = linha válida, mas fora do que se guarda (STM-06 e STM-08). */
export function translateLine(
  row: CsvRow,
  context: LineContext,
  scaleFactor: Decimal,
): Result<StatementLine | undefined> {
  const { fileName } = context;
  const accountCode = row('CD_CONTA');
  const description = row('DS_CONTA');
  if (!isRetainedAccount(accountCode, description)) return ok(undefined);
  const periodOrder = readPeriodOrder(row, fileName);
  if (!periodOrder.ok) return periodOrder;
  if (context.kind === 'BALANCE_SHEET' && periodOrder.value === 'PREVIOUS') return ok(undefined);
  const periodStart = readPeriodStart(row, context);
  if (!periodStart.ok) return periodStart;
  const periodEnd = readDate(row, 'DT_FIM_EXERC', fileName);
  if (!periodEnd.ok) return periodEnd;
  const value = readDecimal(row, 'VL_CONTA', fileName);
  if (!value.ok) return value;
  return ok(
    StatementLine.of({
      scope: context.scope,
      accountCode,
      periodOrder: periodOrder.value,
      periodStart: periodStart.value,
      periodEnd: periodEnd.value,
      description,
      value: value.value.times(scaleFactor),
    }),
  );
}

export function translateShareCount(row: CsvRow, fileName: string): Result<ShareCount> {
  const commonPaidIn = readDecimal(row, 'QT_ACAO_ORDIN_CAP_INTEGR', fileName);
  if (!commonPaidIn.ok) return commonPaidIn;
  const preferredPaidIn = readDecimal(row, 'QT_ACAO_PREF_CAP_INTEGR', fileName);
  if (!preferredPaidIn.ok) return preferredPaidIn;
  const commonTreasury = readDecimal(row, 'QT_ACAO_ORDIN_TESOURO', fileName);
  if (!commonTreasury.ok) return commonTreasury;
  const preferredTreasury = readDecimal(row, 'QT_ACAO_PREF_TESOURO', fileName);
  if (!preferredTreasury.ok) return preferredTreasury;
  return ok(
    ShareCount.of({
      commonPaidIn: commonPaidIn.value,
      preferredPaidIn: preferredPaidIn.value,
      commonTreasury: commonTreasury.value,
      preferredTreasury: preferredTreasury.value,
    }),
  );
}
