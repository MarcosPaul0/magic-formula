import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import {
  aFinancialStatement,
  aStatementLine,
} from '../../../../../test/builders/financial-statement.builder.js';
import { StatementVersionPolicy } from './statement-version.policy.js';

describe('STM-04 StatementVersionPolicy', () => {
  it('marks only the highest version as current and keeps each own receivedAt', () => {
    const first = aFinancialStatement().withVersion(1).withReceivedAt('2026-05-12').build();
    const second = aFinancialStatement().withVersion(2).withReceivedAt('2026-05-20').build();
    const third = aFinancialStatement().withVersion(3).withReceivedAt('2026-06-01').build();

    StatementVersionPolicy.applyTo([second, third, first]);

    expect([first.isCurrent, second.isCurrent, third.isCurrent]).toEqual([false, false, true]);
    expect(first.receivedAt.equals(localDate('2026-05-12'))).toBe(true);
    expect(second.receivedAt.equals(localDate('2026-05-20'))).toBe(true);
    expect(third.receivedAt.equals(localDate('2026-06-01'))).toBe(true);
  });

  it('finds the highest version whatever the order, and none for an empty list', () => {
    expect(StatementVersionPolicy.currentVersionOf([2, 5, 1])).toBe(5);
    expect(StatementVersionPolicy.currentVersionOf([])).toBeUndefined();
  });
});

describe('STM-05 StatementVersionPolicy with a later file', () => {
  it('moves the current mark to the new version and keeps the lines of the previous one', () => {
    const stored = aFinancialStatement()
      .withVersion(1)
      .withLines([aStatementLine('3.05', '100')])
      .build();
    StatementVersionPolicy.applyTo([stored]);
    const incoming = aFinancialStatement()
      .withVersion(2)
      .withLines([aStatementLine('3.05', '200')])
      .build();

    StatementVersionPolicy.applyTo([stored, incoming]);

    expect(incoming.isCurrent).toBe(true);
    expect(stored.isCurrent).toBe(false);
    expect(stored.lines.map((line) => line.value.toString())).toEqual(['100']);
    expect(incoming.lines.map((line) => line.value.toString())).toEqual(['200']);
  });

  it('keeps the stored version as current when a file brings only an older one', () => {
    const stored = aFinancialStatement().withVersion(3).build();
    const older = aFinancialStatement().withVersion(2).build();

    StatementVersionPolicy.applyTo([stored, older]);

    expect(stored.isCurrent).toBe(true);
    expect(older.isCurrent).toBe(false);
  });
});

describe('STM-05 StatementVersionPolicy.reconcile', () => {
  it('keeps the highest version current across stored and incoming versions', () => {
    const stored = aFinancialStatement().withVersion(2).build();
    const incoming = aFinancialStatement().withVersion(1).build();

    const result = StatementVersionPolicy.reconcile([stored], [incoming]);

    expect(result).toHaveLength(2);
    expect(stored.isCurrent).toBe(true);
    expect(incoming.isCurrent).toBe(false);
  });

  it('decides each document apart and prefers the incoming copy of a version', () => {
    const stored = aFinancialStatement().withVersion(1).build();
    const incoming = aFinancialStatement().withVersion(1).build();
    const annual = aFinancialStatement().withVersion(1).withType('ANNUAL').build();

    const result = StatementVersionPolicy.reconcile([stored], [incoming, annual]);

    expect(result).toEqual([incoming, annual]);
    expect(incoming.isCurrent).toBe(true);
    expect(annual.isCurrent).toBe(true);
  });
});
