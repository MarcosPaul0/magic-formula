import { type Decimal, err, type LocalDate, ok, type Result } from '@mf/shared-kernel';

import { type EbitTerm, MissingEbitTermsError } from '../errors/missing-ebit-terms.error.js';
import type { StatementFacts, StatementFigureLine } from '../value-objects/statement-facts.vo.js';
import type { StatementPeriodOrder, StatementScope } from '../value-objects/statement-line.vo.js';

const MONTHS_PER_YEAR = 12;

export interface TrailingTwelveMonthsInput {
  readonly current: StatementFacts;
  readonly scope: StatementScope;
  /** Demonstrações da empresa; as entregues depois de `asOf` são ignoradas aqui. */
  readonly statements: readonly StatementFacts[];
  readonly asOf: LocalDate;
}

/** 03 §2.1: o acumulado do exercício é a linha com o início de período mais antigo. */
function accumulatedEbit(
  statement: StatementFacts,
  scope: StatementScope,
  periodOrder: StatementPeriodOrder,
): StatementFigureLine | undefined {
  return statement.lines
    .filter(
      (line) => line.figure === 'ebit' && line.scope === scope && line.periodOrder === periodOrder,
    )
    .reduce<StatementFigureLine | undefined>(
      (oldest, line) => (oldest && !line.periodStart.isBefore(oldest.periodStart) ? oldest : line),
      undefined,
    );
}

function latestPublishedEbit(
  input: TrailingTwelveMonthsInput,
  isWantedDocument: (statement: StatementFacts) => boolean,
): Decimal | undefined {
  const versions = input.statements
    .filter((statement) => !statement.receivedAt.isAfter(input.asOf) && isWantedDocument(statement))
    .sort((left, right) => right.version - left.version);
  for (const statement of versions) {
    const line = accumulatedEbit(statement, input.scope, 'LATEST');
    if (line) return line.value;
  }
  return undefined;
}

/** IND-03: vale para exercício fora de dezembro, porque parte do início do exercício do próprio ITR. */
function annualEbit(input: TrailingTwelveMonthsInput, fiscalYearStart: LocalDate) {
  const previousFiscalYearEnd = fiscalYearStart.plusDays(-1);
  return latestPublishedEbit(
    input,
    (statement) =>
      statement.type === 'ANNUAL' && statement.referenceDate.equals(previousFiscalYearEnd),
  );
}

/** Compara nos dois sentidos porque 29/02 menos um ano e 28/02 mais um ano não são inversos. */
function isSameQuarterOfPreviousYear(candidate: LocalDate, reference: LocalDate): boolean {
  return (
    candidate.equals(reference.plusMonths(-MONTHS_PER_YEAR)) ||
    candidate.plusMonths(MONTHS_PER_YEAR).equals(reference)
  );
}

/** IND-04: o comparativo do próprio ITR vem reapresentado; o ITR antigo é só o recurso. */
function previousYearToDateEbit(input: TrailingTwelveMonthsInput): Decimal | undefined {
  const comparative = accumulatedEbit(input.current, input.scope, 'PREVIOUS');
  if (comparative) return comparative.value;
  return latestPublishedEbit(
    input,
    (statement) =>
      statement.type === 'QUARTERLY' &&
      isSameQuarterOfPreviousYear(statement.referenceDate, input.current.referenceDate),
  );
}

function calculateFromQuarterly(
  input: TrailingTwelveMonthsInput,
  yearToDate: StatementFigureLine,
): Result<Decimal, MissingEbitTermsError> {
  const annual = annualEbit(input, yearToDate.periodStart);
  const previousYearToDate = previousYearToDateEbit(input);
  if (annual && previousYearToDate) {
    return ok(yearToDate.value.plus(annual).minus(previousYearToDate));
  }
  const missingTerms: readonly EbitTerm[] = [
    ...(annual ? [] : (['ebitAnnual'] as const)),
    ...(previousYearToDate ? [] : (['ebitPreviousYtd'] as const)),
  ];
  return err(new MissingEbitTermsError(missingTerms));
}

/** RF-IND-01, 03 §2.1, livro nota 48. */
export const TrailingTwelveMonthsCalculator = {
  /** IND-05: o acumulado do exercício corrente de um ITR ou DFP. */
  yearToDate(statement: StatementFacts, scope: StatementScope): Decimal | undefined {
    return accumulatedEbit(statement, scope, 'LATEST')?.value;
  },

  calculate(input: TrailingTwelveMonthsInput): Result<Decimal, MissingEbitTermsError> {
    const yearToDate = accumulatedEbit(input.current, input.scope, 'LATEST');
    if (input.current.type === 'ANNUAL') {
      return yearToDate ? ok(yearToDate.value) : err(new MissingEbitTermsError(['ebitAnnual']));
    }
    if (!yearToDate) return err(new MissingEbitTermsError(['ebitYtd']));
    return calculateFromQuarterly(input, yearToDate);
  },
};
