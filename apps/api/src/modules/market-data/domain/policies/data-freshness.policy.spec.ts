import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import { DataFreshnessPolicy } from './data-freshness.policy.js';

const AFTER_DEADLINE = localDate('2026-08-20');

describe('DataFreshnessPolicy for quotes', () => {
  it('does not alert with exactly 5 weekdays since the last session', () => {
    const freshness = DataFreshnessPolicy.evaluate({
      today: localDate('2026-10-30'),
      lastSession: localDate('2026-10-23'),
      lastStatementImportDate: AFTER_DEADLINE,
    });

    expect(freshness.isQuotesStale).toBe(false);
  });

  it('alerts with 6 weekdays since the last session', () => {
    const freshness = DataFreshnessPolicy.evaluate({
      today: localDate('2026-10-30'),
      lastSession: localDate('2026-10-22'),
      lastStatementImportDate: AFTER_DEADLINE,
    });

    expect(freshness.isQuotesStale).toBe(true);
  });

  it('does not count the weekend', () => {
    const freshness = DataFreshnessPolicy.evaluate({
      today: localDate('2026-11-01'),
      lastSession: localDate('2026-10-23'),
      lastStatementImportDate: AFTER_DEADLINE,
    });

    expect(freshness.isQuotesStale).toBe(false);
  });

  it('does not alert on an empty quote table', () => {
    const freshness = DataFreshnessPolicy.evaluate({
      today: localDate('2026-10-30'),
      lastSession: undefined,
      lastStatementImportDate: AFTER_DEADLINE,
    });

    expect(freshness.isQuotesStale).toBe(false);
  });
});

describe('DataFreshnessPolicy for statements', () => {
  const lastSession = localDate('2026-10-29');

  it('does not alert with an import completed after the latest passed deadline', () => {
    const freshness = DataFreshnessPolicy.evaluate({
      today: localDate('2026-10-30'),
      lastSession,
      lastStatementImportDate: localDate('2026-08-15'),
    });

    expect(freshness.isStatementsStale).toBe(false);
  });

  it('alerts when the last import was on the deadline itself', () => {
    const freshness = DataFreshnessPolicy.evaluate({
      today: localDate('2026-10-30'),
      lastSession,
      lastStatementImportDate: localDate('2026-08-14'),
    });

    expect(freshness.isStatementsStale).toBe(true);
  });

  it('alerts with no statement import at all', () => {
    const freshness = DataFreshnessPolicy.evaluate({
      today: localDate('2026-10-30'),
      lastSession,
      lastStatementImportDate: undefined,
    });

    expect(freshness.isStatementsStale).toBe(true);
  });

  it('does not alert on the deadline day, which has not passed yet', () => {
    const freshness = DataFreshnessPolicy.evaluate({
      today: localDate('2026-11-14'),
      lastSession,
      lastStatementImportDate: localDate('2026-08-15'),
    });

    expect(freshness.isStatementsStale).toBe(false);
  });
});
