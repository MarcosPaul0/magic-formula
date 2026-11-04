import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import {
  aFigureLine,
  aStatementFacts,
  decimal,
} from '../../../../../test/builders/statement-facts.builder.js';
import type { StatementFacts } from '../value-objects/statement-facts.vo.js';
import { TrailingTwelveMonthsCalculator } from './trailing-twelve-months.calculator.js';

const AS_OF = localDate('2026-10-30');

/** Valores reais da WEG S.A. (CNPJ 84429695000111), conta 3.05 consolidada, em reais. */
const WEG_DFP_2025 = aStatementFacts()
  .annual('2025-12-31')
  .withReceivedAt('2026-02-25')
  .withLines(
    aFigureLine({ periodStart: '2025-01-01', periodEnd: '2025-12-31', value: '7998741000' }),
    aFigureLine({
      periodOrder: 'PREVIOUS',
      periodStart: '2024-01-01',
      periodEnd: '2024-12-31',
      value: '7690528000',
    }),
  )
  .build();

const WEG_ITR_1T26 = aStatementFacts()
  .quarterly('2026-03-31')
  .withReceivedAt('2026-04-29')
  .withLines(
    aFigureLine({ periodStart: '2026-01-01', periodEnd: '2026-03-31', value: '1848752000' }),
    aFigureLine({
      periodOrder: 'PREVIOUS',
      periodStart: '2025-01-01',
      periodEnd: '2025-03-31',
      value: '1943387000',
    }),
  )
  .build();

const WEG_ITR_2T26 = aStatementFacts()
  .quarterly('2026-06-30')
  .withReceivedAt('2026-07-22')
  .withLines(
    aFigureLine({ periodStart: '2026-04-01', periodEnd: '2026-06-30', value: '1956643000' }),
    aFigureLine({ periodStart: '2026-01-01', periodEnd: '2026-06-30', value: '3805395000' }),
    aFigureLine({
      periodOrder: 'PREVIOUS',
      periodStart: '2025-04-01',
      periodEnd: '2025-06-30',
      value: '2021942000',
    }),
    aFigureLine({
      periodOrder: 'PREVIOUS',
      periodStart: '2025-01-01',
      periodEnd: '2025-06-30',
      value: '3965329000',
    }),
  )
  .build();

const WEG_ITR_3T26 = aStatementFacts()
  .quarterly('2026-09-30')
  .withReceivedAt('2026-10-21')
  .withLines(
    aFigureLine({ periodStart: '2026-07-01', periodEnd: '2026-09-30', value: '2082525000' }),
    aFigureLine({ periodStart: '2026-01-01', periodEnd: '2026-09-30', value: '5887920000' }),
    aFigureLine({
      periodOrder: 'PREVIOUS',
      periodStart: '2025-07-01',
      periodEnd: '2025-09-30',
      value: '2036845000',
    }),
    aFigureLine({
      periodOrder: 'PREVIOUS',
      periodStart: '2025-01-01',
      periodEnd: '2025-09-30',
      value: '6002174000',
    }),
  )
  .build();

function ebitTtm(current: StatementFacts, statements: readonly StatementFacts[]) {
  return TrailingTwelveMonthsCalculator.calculate({
    current,
    scope: 'CONSOLIDATED',
    statements,
    asOf: AS_OF,
  });
}

function expectEbitTtm(result: ReturnType<typeof ebitTtm>, expected: string): void {
  expect(result.ok ? result.value.toString() : result.error.message).toBe(expected);
}

function expectMissingTerms(result: ReturnType<typeof ebitTtm>, expected: readonly string[]): void {
  expect(result.ok ? 'calculated' : result.error.missingTerms).toEqual(expected);
}

describe('RF-IND-01 TrailingTwelveMonthsCalculator', () => {
  it('IND-01 uses the fiscal year figure of an annual statement', () => {
    expectEbitTtm(ebitTtm(WEG_DFP_2025, [WEG_DFP_2025]), '7998741000');
  });

  it('IND-01 reports the annual term when the annual statement has no figure in the scope', () => {
    const annual = aStatementFacts()
      .annual('2025-12-31')
      .withLines(
        aFigureLine({
          scope: 'INDIVIDUAL',
        }),
      )
      .build();

    expectMissingTerms(ebitTtm(annual, [annual]), ['ebitAnnual']);
  });

  it('IND-02 computes the real WEG first quarter case', () => {
    expectEbitTtm(ebitTtm(WEG_ITR_1T26, [WEG_ITR_1T26, WEG_DFP_2025]), '7904106000');
  });

  it('IND-02 computes the real WEG second quarter case', () => {
    expectEbitTtm(ebitTtm(WEG_ITR_2T26, [WEG_ITR_2T26, WEG_DFP_2025]), '7838807000');
  });

  it('IND-02 computes the real WEG third quarter case', () => {
    expectEbitTtm(ebitTtm(WEG_ITR_3T26, [WEG_ITR_3T26, WEG_DFP_2025]), '7884487000');
  });

  it('IND-02 reports every missing term instead of failing', () => {
    const noComparative = aStatementFacts()
      .quarterly('2026-06-30')
      .withLines(aFigureLine({ value: '3805395000' }))
      .build();

    expectMissingTerms(ebitTtm(noComparative, [noComparative]), ['ebitAnnual', 'ebitPreviousYtd']);
  });

  it('IND-02 reports only the year to date when the quarterly statement has no figure', () => {
    const empty = aStatementFacts().quarterly('2026-06-30').build();

    expectMissingTerms(ebitTtm(empty, [empty, WEG_DFP_2025]), ['ebitYtd']);
  });

  it('IND-02 treats an annual statement outside the chosen scope as a missing term', () => {
    const individualAnnual = aStatementFacts()
      .annual('2025-12-31')
      .withReceivedAt('2026-02-25')
      .withLines(
        aFigureLine({ scope: 'INDIVIDUAL', periodStart: '2025-01-01', periodEnd: '2025-12-31' }),
      )
      .build();

    expectMissingTerms(ebitTtm(WEG_ITR_2T26, [WEG_ITR_2T26, individualAnnual]), ['ebitAnnual']);
  });

  it('IND-02 uses the highest annual version published up to the as-of date', () => {
    const lateRestatement = aStatementFacts()
      .annual('2025-12-31')
      .withVersion(2)
      .withReceivedAt('2026-10-31')
      .withLines(aFigureLine({ periodStart: '2025-01-01', periodEnd: '2025-12-31', value: '1' }))
      .build();
    const restatement = aStatementFacts()
      .annual('2025-12-31')
      .withVersion(2)
      .withReceivedAt('2026-10-30')
      .withLines(
        aFigureLine({ periodStart: '2025-01-01', periodEnd: '2025-12-31', value: '8000000000' }),
      )
      .build();

    expectEbitTtm(
      ebitTtm(WEG_ITR_2T26, [WEG_ITR_2T26, WEG_DFP_2025, lateRestatement]),
      '7838807000',
    );
    expectEbitTtm(ebitTtm(WEG_ITR_2T26, [WEG_ITR_2T26, WEG_DFP_2025, restatement]), '7840066000');
  });

  it('IND-03 finds the annual statement of a fiscal year that does not end in December', () => {
    const quarterly = aStatementFacts()
      .quarterly('2026-09-30')
      .withReceivedAt('2026-10-15')
      .withLines(
        aFigureLine({ periodStart: '2026-04-01', periodEnd: '2026-09-30', value: '300' }),
        aFigureLine({
          periodOrder: 'PREVIOUS',
          periodStart: '2025-04-01',
          periodEnd: '2025-09-30',
          value: '200',
        }),
      )
      .build();
    const marchAnnual = aStatementFacts()
      .annual('2026-03-31')
      .withReceivedAt('2026-05-20')
      .withLines(aFigureLine({ periodStart: '2025-04-01', periodEnd: '2026-03-31', value: '1000' }))
      .build();
    const decemberDecoy = aStatementFacts()
      .annual('2025-12-31')
      .withReceivedAt('2026-02-20')
      .withLines(aFigureLine({ periodStart: '2025-01-01', periodEnd: '2025-12-31', value: '9999' }))
      .build();

    expectEbitTtm(ebitTtm(quarterly, [quarterly, decemberDecoy, marchAnnual]), '1100');
  });

  describe('IND-04 without the PREVIOUS comparative', () => {
    const quarterly = aStatementFacts()
      .quarterly('2026-06-30')
      .withLines(aFigureLine({ value: '300' }))
      .build();
    const annual = aStatementFacts()
      .annual('2025-12-31')
      .withReceivedAt('2026-02-25')
      .withLines(aFigureLine({ periodStart: '2025-01-01', periodEnd: '2025-12-31', value: '1000' }))
      .build();
    const previousYear = (received: string) =>
      aStatementFacts()
        .quarterly('2025-06-30')
        .withReceivedAt(received)
        .withLines(
          aFigureLine({ periodStart: '2025-04-01', periodEnd: '2025-06-30', value: '90' }),
          aFigureLine({ periodStart: '2025-01-01', periodEnd: '2025-06-30', value: '200' }),
        )
        .build();

    it('IND-04 uses the accumulated figure of the same quarter of the previous year', () => {
      const anotherQuarter = aStatementFacts()
        .quarterly('2025-03-31')
        .withReceivedAt('2025-04-30')
        .withLines(aFigureLine({ periodStart: '2025-01-01', periodEnd: '2025-03-31', value: '7' }))
        .build();

      expectEbitTtm(
        ebitTtm(quarterly, [quarterly, annual, anotherQuarter, previousYear('2025-07-22')]),
        '1100',
      );
    });

    it('IND-04 ignores the previous year statement delivered after the as-of date', () => {
      expectMissingTerms(ebitTtm(quarterly, [quarterly, annual, previousYear('2026-10-31')]), [
        'ebitPreviousYtd',
      ]);
    });

    it('IND-04 keeps the comparative when it exists, even with the old statement available', () => {
      const withComparative = aStatementFacts()
        .quarterly('2026-06-30')
        .withLines(
          aFigureLine({ value: '300' }),
          aFigureLine({
            periodOrder: 'PREVIOUS',
            periodStart: '2025-01-01',
            periodEnd: '2025-06-30',
            value: '250',
          }),
        )
        .build();

      expectEbitTtm(
        ebitTtm(withComparative, [withComparative, annual, previousYear('2025-07-22')]),
        '1050',
      );
    });

    it('IND-04 matches the same quarter across a leap day', () => {
      const leapQuarterly = aStatementFacts()
        .quarterly('2025-02-28')
        .withLines(aFigureLine({ periodStart: '2024-09-01', periodEnd: '2025-02-28', value: '50' }))
        .build();
      const leapPrevious = aStatementFacts()
        .quarterly('2024-02-29')
        .withReceivedAt('2024-04-10')
        .withLines(aFigureLine({ periodStart: '2023-09-01', periodEnd: '2024-02-29', value: '20' }))
        .build();
      const augustAnnual = aStatementFacts()
        .annual('2024-08-31')
        .withReceivedAt('2024-10-10')
        .withLines(
          aFigureLine({ periodStart: '2023-09-01', periodEnd: '2024-08-31', value: '100' }),
        )
        .build();

      expectEbitTtm(ebitTtm(leapQuarterly, [leapQuarterly, augustAnnual, leapPrevious]), '130');
    });
  });

  it('IND-05 reads the WEG 2026 second quarter year to date, not the isolated quarter', () => {
    const yearToDate = TrailingTwelveMonthsCalculator.yearToDate(WEG_ITR_2T26, 'CONSOLIDATED');

    expect(yearToDate?.toString()).toBe('3805395000');
  });
});

describe('RF-IND-05 TrailingTwelveMonthsCalculator.calculateWithTerms', () => {
  const ebitSource = (value: string, description = 'Resultado Antes do Resultado Financeiro') => [
    { accountCode: '3.05', description, value: decimal(value) },
  ];
  const annual = aStatementFacts()
    .annual('2025-12-31')
    .withReceivedAt('2026-02-25')
    .withLines(
      aFigureLine({
        periodStart: '2025-01-01',
        periodEnd: '2025-12-31',
        value: '7998741000',
        sources: ebitSource('7998741000'),
      }),
    )
    .build();
  const quarterly = aStatementFacts()
    .quarterly('2026-06-30')
    .withVersion(2)
    .withReceivedAt('2026-07-22')
    .withLines(
      aFigureLine({
        periodStart: '2026-04-01',
        periodEnd: '2026-06-30',
        value: '1956643000',
        sources: ebitSource('1956643000'),
      }),
      aFigureLine({
        periodStart: '2026-01-01',
        periodEnd: '2026-06-30',
        value: '3805395000',
        sources: ebitSource('3805395000'),
      }),
      aFigureLine({
        periodOrder: 'PREVIOUS',
        periodStart: '2025-01-01',
        periodEnd: '2025-06-30',
        value: '3965329000',
        sources: ebitSource('3965329000'),
      }),
    )
    .build();
  const documentOf = (statement: StatementFacts) => ({
    type: statement.type,
    referenceDate: statement.referenceDate,
    version: statement.version,
    receivedAt: statement.receivedAt,
    link: statement.link,
  });
  const withTerms = (current: StatementFacts, statements: readonly StatementFacts[]) =>
    TrailingTwelveMonthsCalculator.calculateWithTerms({
      current,
      scope: 'CONSOLIDATED',
      statements,
      asOf: AS_OF,
    });

  it('DET-03 returns the three terms of a quarterly statement with document and accounts', () => {
    const result = withTerms(quarterly, [quarterly, annual]);

    expect(result.ok && result.value.value.toString()).toBe('7838807000');
    expect(result.ok && result.value.terms).toEqual([
      {
        term: 'ebitYtd',
        value: decimal('3805395000'),
        document: documentOf(quarterly),
        sources: ebitSource('3805395000'),
      },
      {
        term: 'ebitAnnual',
        value: decimal('7998741000'),
        document: documentOf(annual),
        sources: ebitSource('7998741000'),
      },
      {
        term: 'ebitPreviousYtd',
        value: decimal('3965329000'),
        document: documentOf(quarterly),
        sources: ebitSource('3965329000'),
      },
    ]);
  });

  it('DET-03 points the previous year term to the old quarterly statement when it is the source', () => {
    const noComparative = aStatementFacts()
      .quarterly('2026-06-30')
      .withLines(aFigureLine({ value: '300', sources: ebitSource('300') }))
      .build();
    const previousYear = aStatementFacts()
      .quarterly('2025-06-30')
      .withReceivedAt('2025-07-22')
      .withLines(
        aFigureLine({
          periodStart: '2025-01-01',
          periodEnd: '2025-06-30',
          value: '200',
          sources: ebitSource('200', 'EBIT'),
        }),
      )
      .build();

    const result = withTerms(noComparative, [noComparative, annual, previousYear]);
    const previousTerm = result.ok
      ? result.value.terms.find(({ term }) => term === 'ebitPreviousYtd')
      : undefined;

    expect(previousTerm).toEqual({
      term: 'ebitPreviousYtd',
      value: decimal('200'),
      document: documentOf(previousYear),
      sources: ebitSource('200', 'EBIT'),
    });
  });

  it('DET-03 returns the annual figure as the only term of an annual statement', () => {
    const result = withTerms(annual, [annual]);

    expect(result.ok && result.value.value.toString()).toBe('7998741000');
    expect(result.ok && result.value.terms).toEqual([
      {
        term: 'ebitAnnual',
        value: decimal('7998741000'),
        document: documentOf(annual),
        sources: ebitSource('7998741000'),
      },
    ]);
  });

  it('DET-03 reports the same missing terms as the plain calculation', () => {
    const result = withTerms(quarterly, [quarterly]);

    expect(result.ok ? 'calculated' : result.error.missingTerms).toEqual(['ebitAnnual']);
  });
});
