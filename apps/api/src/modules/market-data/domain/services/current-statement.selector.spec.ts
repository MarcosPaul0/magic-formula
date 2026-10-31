import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import {
  aFigureLine,
  aStatementFacts,
} from '../../../../../test/builders/statement-facts.builder.js';
import { CurrentStatementSelector } from './current-statement.selector.js';
import { TrailingTwelveMonthsCalculator } from './trailing-twelve-months.calculator.js';

const AS_OF = localDate('2026-08-15');
const BALANCE = aFigureLine({ figure: 'currentAssets', periodStart: '2026-06-30' });

const statementOf = (referenceDate: string, version: number, receivedAt: string) =>
  aStatementFacts()
    .quarterly(referenceDate)
    .withVersion(version)
    .withReceivedAt(receivedAt)
    .withLines(BALANCE)
    .build();

describe('RNF-PRE-03 CurrentStatementSelector', () => {
  it('PIT-01 picks the highest reference date and, in it, the highest delivered version', () => {
    const older = statementOf('2026-03-31', 3, '2026-05-10');
    const firstVersion = statementOf('2026-06-30', 1, '2026-07-22');
    const secondVersion = statementOf('2026-06-30', 2, '2026-08-15');

    const selected = CurrentStatementSelector.select([firstVersion, older, secondVersion], AS_OF);

    expect(selected?.statement).toBe(secondVersion);
    expect(selected?.hasEmptyCurrentVersion).toBe(false);
  });

  it('PIT-01 prefers the annual statement when the reference date ties with a quarterly one', () => {
    const quarterly = statementOf('2025-12-31', 2, '2026-02-01');
    const annual = aStatementFacts()
      .annual('2025-12-31')
      .withReceivedAt('2026-02-01')
      .withLines(BALANCE)
      .build();

    const selected = CurrentStatementSelector.select([quarterly, annual], AS_OF);

    expect(selected?.statement).toBe(annual);
  });

  it('PIT-02 ignores a statement received after the as-of date in the choice and in the EBIT terms', () => {
    const current = aStatementFacts()
      .quarterly('2026-06-30')
      .withReceivedAt('2026-07-22')
      .withLines(
        BALANCE,
        aFigureLine({ value: '300' }),
        aFigureLine({
          periodOrder: 'PREVIOUS',
          periodStart: '2025-01-01',
          periodEnd: '2025-06-30',
          value: '200',
        }),
      )
      .build();
    const future = statementOf('2026-09-30', 1, '2026-08-16');
    const futureAnnual = aStatementFacts()
      .annual('2025-12-31')
      .withReceivedAt('2026-08-16')
      .withLines(aFigureLine({ periodStart: '2025-01-01', periodEnd: '2025-12-31' }))
      .build();
    const statements = [current, future, futureAnnual];

    const selected = CurrentStatementSelector.select(statements, AS_OF);
    const ebitTtm = TrailingTwelveMonthsCalculator.calculate({
      current,
      scope: 'CONSOLIDATED',
      statements,
      asOf: AS_OF,
    });

    expect(selected?.statement).toBe(current);
    expect(ebitTtm.ok ? 'calculated' : ebitTtm.error.missingTerms).toEqual(['ebitAnnual']);
  });

  it('PIT-02 finds no statement when all of them were received after the as-of date', () => {
    expect(
      CurrentStatementSelector.select([statementOf('2026-06-30', 1, '2026-08-16')], AS_OF),
    ).toBeUndefined();
  });

  it('PIT-03 falls back to the previous statement with lines and marks the empty current version', () => {
    const previous = statementOf('2026-03-31', 1, '2026-04-29');
    const emptyCurrent = aStatementFacts()
      .quarterly('2026-06-30')
      .withVersion(1)
      .withReceivedAt('2026-07-22')
      .build();
    const laterVersionWithLines = statementOf('2026-06-30', 2, '2026-08-16');

    const selected = CurrentStatementSelector.select(
      [emptyCurrent, previous, laterVersionWithLines],
      AS_OF,
    );

    expect(selected?.statement).toBe(previous);
    expect(selected?.hasEmptyCurrentVersion).toBe(true);
  });

  it('PIT-03 finds no statement when no delivered version has lines', () => {
    const empty = aStatementFacts().quarterly('2026-06-30').withReceivedAt('2026-07-22').build();

    expect(CurrentStatementSelector.select([empty], AS_OF)).toBeUndefined();
  });

  it('PIT-06 chooses the consolidated scope when the consolidated current assets exist', () => {
    const statement = aStatementFacts()
      .quarterly('2026-06-30')
      .withLines(aFigureLine({ figure: 'currentAssets', scope: 'INDIVIDUAL' }), BALANCE)
      .build();

    expect(CurrentStatementSelector.select([statement], AS_OF)?.scope).toBe('CONSOLIDATED');
  });

  it('PIT-06 chooses the individual scope even if another consolidated figure exists', () => {
    const statement = aStatementFacts()
      .quarterly('2026-06-30')
      .withLines(
        aFigureLine({ figure: 'currentAssets', scope: 'INDIVIDUAL' }),
        aFigureLine({ figure: 'currentAssets', periodOrder: 'PREVIOUS' }),
        aFigureLine({ figure: 'ebit' }),
      )
      .build();

    expect(CurrentStatementSelector.select([statement], AS_OF)?.scope).toBe('INDIVIDUAL');
  });
});
