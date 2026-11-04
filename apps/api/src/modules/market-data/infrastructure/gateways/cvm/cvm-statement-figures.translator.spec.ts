import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import { decimal } from '../../../../../../test/builders/statement-facts.builder.js';
import {
  type CvmStatementRow,
  translateStatementFigures,
} from './cvm-statement-figures.translator.js';

function aRow(
  accountCode: string,
  value: string,
  overrides: Partial<CvmStatementRow> = {},
): CvmStatementRow {
  return {
    scope: 'CONSOLIDATED',
    accountCode,
    periodOrder: 'LATEST',
    periodStart: localDate('2026-06-30'),
    periodEnd: localDate('2026-06-30'),
    description: 'Conta',
    value: decimal(value),
    ...overrides,
  };
}

function leases(rows: readonly CvmStatementRow[]) {
  return translateStatementFigures(rows)
    .filter((line) => line.figure === 'leaseLiabilities')
    .map((line) => [line.scope, line.periodOrder, line.value.toString()]);
}

describe('03 §2 translateStatementFigures', () => {
  it('names every account used by the calculation and drops the others', () => {
    const figures = translateStatementFigures([
      aRow('3.05', '1'),
      aRow('1.01', '2'),
      aRow('1.01.01', '3'),
      aRow('1.01.02', '4'),
      aRow('2.01', '5'),
      aRow('2.01.04', '6'),
      aRow('2.02.01', '7'),
      aRow('1.02.03', '8'),
      aRow('2.03', '9'),
      aRow('2.03.09', '10'),
      aRow('1', '11'),
      aRow('1.02.04', '12'),
      aRow('3.11', '13'),
      aRow('3.11.01', '14'),
    ]);

    expect(figures.map((line) => [line.figure, line.value.toString()])).toEqual([
      ['ebit', '1'],
      ['currentAssets', '2'],
      ['cash', '3'],
      ['financialInvestments', '4'],
      ['currentLiabilities', '5'],
      ['currentLoans', '6'],
      ['nonCurrentLoans', '7'],
      ['fixedAssets', '8'],
      ['equity', '9'],
      ['minorityInterest', '10'],
    ]);
  });

  it('IND-05 keeps the period and order of account 3.05 so the accumulated line can be found', () => {
    const [line] = translateStatementFigures([
      aRow('3.05', '3805395000', {
        periodStart: localDate('2026-01-01'),
        periodEnd: localDate('2026-06-30'),
      }),
    ]);

    expect(line).toEqual({
      scope: 'CONSOLIDATED',
      figure: 'ebit',
      periodOrder: 'LATEST',
      periodStart: localDate('2026-01-01'),
      periodEnd: localDate('2026-06-30'),
      value: decimal('3805395000'),
      sources: [{ accountCode: '3.05', description: 'Conta', value: decimal('3805395000') }],
    });
  });

  it('DET-01 keeps code, description and value of each account used', () => {
    const figures = translateStatementFigures([
      aRow('3.05', '3805395000', { description: 'Resultado Antes do Resultado Financeiro' }),
      aRow('1.02.03', '8', { description: 'Imobilizado' }),
      aRow('1.02.04', '12', { description: 'Intangível' }),
    ]);

    expect(
      figures.map((line) => [
        line.figure,
        line.sources.map((source) => [source.accountCode, source.description, source.value]),
      ]),
    ).toEqual([
      ['ebit', [['3.05', 'Resultado Antes do Resultado Financeiro', decimal('3805395000')]]],
      ['fixedAssets', [['1.02.03', 'Imobilizado', decimal('8')]]],
    ]);
  });

  it('DET-01 keeps one source per lease subaccount, without the parent account', () => {
    const [lease] = translateStatementFigures([
      aRow('2.01.05.02', '999', { description: 'Arrendamentos' }),
      aRow('2.01.05.02.04', '60', { description: 'Arrendamento mercantil' }),
      aRow('2.02.02.02.03', '40', { description: 'Arrendamentos a pagar' }),
      aRow('2.01.05.02.09', '7', { description: 'Dividendos' }),
    ]);

    expect(lease?.value).toEqual(decimal('100'));
    expect(lease?.sources).toEqual([
      { accountCode: '2.01.05.02.04', description: 'Arrendamento mercantil', value: decimal('60') },
      { accountCode: '2.02.02.02.03', description: 'Arrendamentos a pagar', value: decimal('40') },
    ]);
  });

  it('IND-14 sums the lease accounts of 2.01.05 and 2.02.02', () => {
    const rows = [
      aRow('2.01.05.02.04', '183672000', { description: 'Arrendamentos' }),
      aRow('2.02.02.02.03', '584717000', { description: 'Arrendamentos' }),
    ];

    expect(leases(rows)).toEqual([['CONSOLIDATED', 'LATEST', '768389000']]);
  });

  it('IND-14 does not sum an account and its subaccount', () => {
    const rows = [
      aRow('2.01.05.02', '999', { description: 'Arrendamentos' }),
      aRow('2.01.05.02.04', '60', { description: 'Arrendamento mercantil' }),
      aRow('2.01.05.02.05', '40', { description: 'Arrendamento financeiro' }),
    ];

    expect(leases(rows)).toEqual([['CONSOLIDATED', 'LATEST', '100']]);
  });

  it('IND-14 ignores accounts of the range without a lease description', () => {
    const rows = [
      aRow('2.01.05.02.04', '10', { description: 'Arrendamento' }),
      aRow('2.01.05.02.09', '999', { description: 'Dividendos' }),
    ];

    expect(leases(rows)).toEqual([['CONSOLIDATED', 'LATEST', '10']]);
  });

  it('IND-14 keeps scopes and periods apart', () => {
    const rows = [
      aRow('2.01.05.02.04', '10', { description: 'Arrendamento' }),
      aRow('2.01.05.02.04', '20', { description: 'Arrendamento', scope: 'INDIVIDUAL' }),
      aRow('2.01.05.02.04', '30', {
        description: 'Arrendamento',
        periodOrder: 'PREVIOUS',
        periodStart: localDate('2025-12-31'),
        periodEnd: localDate('2025-12-31'),
      }),
    ];

    expect(leases(rows)).toEqual([
      ['CONSOLIDATED', 'LATEST', '10'],
      ['INDIVIDUAL', 'LATEST', '20'],
      ['CONSOLIDATED', 'PREVIOUS', '30'],
    ]);
  });

  it('IND-14 produces no lease line when the statement has none', () => {
    expect(leases([aRow('2.01', '5')])).toEqual([]);
  });
});
