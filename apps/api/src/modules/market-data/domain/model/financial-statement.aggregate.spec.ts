import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import {
  aFinancialStatement,
  aStatementLine,
} from '../../../../../test/builders/financial-statement.builder.js';
import { FinancialStatement } from './financial-statement.aggregate.js';

describe('FinancialStatement', () => {
  it('is born not current, with the document key as identity', () => {
    const statement = aFinancialStatement().withVersion(2).withType('ANNUAL').build();

    expect(statement.isCurrent).toBe(false);
    expect(statement.id).toBe('84429695000111|2026-06-30|2|ANNUAL');
  });

  it('exposes the document fields and an older version may have no lines', () => {
    const statement = aFinancialStatement().withReceivedAt('2026-08-01').build();

    expect(statement.cnpj.value).toBe('84429695000111');
    expect(statement.referenceDate.toString()).toBe('2026-06-30');
    expect(statement.receivedAt.toString()).toBe('2026-08-01');
    expect(statement.version).toBe(1);
    expect(statement.type).toBe('QUARTERLY');
    expect(statement.link).toBe('http://www.rad.cvm.gov.br/documento');
    expect(statement.cvmCode).toBe('005410');
    expect(statement.lines).toEqual([]);
    expect(statement.shareCount).toBeUndefined();
  });

  it.each([0, -1, 1.5])('rejects version %s', (version) => {
    const valid = aFinancialStatement().build();

    const result = FinancialStatement.create({
      cnpj: valid.cnpj,
      referenceDate: valid.referenceDate,
      version,
      type: valid.type,
      receivedAt: valid.receivedAt,
      link: valid.link,
      cvmCode: valid.cvmCode,
      lines: [],
      shareCount: undefined,
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_INVALID_STATEMENT_VERSION');
  });

  it('restores the current mark and the lines as stored', () => {
    const valid = aFinancialStatement().build();
    const line = aStatementLine();

    const restored = FinancialStatement.restore(
      {
        cnpj: valid.cnpj,
        referenceDate: localDate('2025-12-31'),
        version: 4,
        type: 'ANNUAL',
        receivedAt: valid.receivedAt,
        link: valid.link,
        cvmCode: valid.cvmCode,
        lines: [line],
        shareCount: undefined,
      },
      true,
    );

    expect(restored.isCurrent).toBe(true);
    expect(restored.version).toBe(4);
    expect(restored.lines[0]?.equals(line)).toBe(true);
    expect(line.accountCode).toBe('3.05');
    expect(line.scope).toBe('CONSOLIDATED');
    expect(line.periodOrder).toBe('LATEST');
    expect(line.periodStart.toString()).toBe('2026-01-01');
    expect(line.periodEnd.toString()).toBe('2026-06-30');
    expect(line.description).toContain('Resultado');
  });
});
