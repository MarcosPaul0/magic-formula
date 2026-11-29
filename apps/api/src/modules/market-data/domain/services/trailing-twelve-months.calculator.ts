import { type Decimal, err, type LocalDate, ok, type Result } from '@mf/shared-kernel';

import { type EbitTerm, MissingEbitTermsError } from '../errors/missing-ebit-terms.error.js';
import type {
  StatementFacts,
  StatementFigureLine,
  StatementFigureSource,
} from '../value-objects/statement-facts.vo.js';
import type { StatementPeriodOrder, StatementScope } from '../value-objects/statement-line.vo.js';

const MONTHS_PER_YEAR = 12;

export interface TrailingTwelveMonthsInput {
  readonly current: StatementFacts;
  readonly scope: StatementScope;
  /** Demonstrações da empresa; as entregues depois de `asOf` são ignoradas aqui. */
  readonly statements: readonly StatementFacts[];
  readonly asOf: LocalDate;
}

/** RF-IND-05: o documento de onde veio um termo, sem as linhas. */
export type StatementDocument = Pick<
  StatementFacts,
  'type' | 'referenceDate' | 'version' | 'receivedAt' | 'link'
>;

export interface EbitTermFacts {
  readonly term: EbitTerm;
  readonly value: Decimal;
  readonly document: StatementDocument;
  readonly sources: readonly StatementFigureSource[];
}

/** O EBIT LTM e os termos que o formam: só `ebitAnnual` numa DFP; YTD, anual e YTD anterior num ITR. */
export interface EbitTtmWithTerms {
  readonly value: Decimal;
  readonly terms: readonly EbitTermFacts[];
}

interface FoundEbit {
  readonly statement: StatementFacts;
  readonly line: StatementFigureLine;
}

/** 03 §2.1: o acumulado do exercício é a linha com o início de período mais antigo. */
function accumulatedEbit(
  statement: StatementFacts,
  scope: StatementScope,
  periodOrder: StatementPeriodOrder,
): FoundEbit | undefined {
  const line = statement.lines
    .filter(
      (item) => item.figure === 'ebit' && item.scope === scope && item.periodOrder === periodOrder,
    )
    .reduce<StatementFigureLine | undefined>(
      (oldest, item) => (oldest && !item.periodStart.isBefore(oldest.periodStart) ? oldest : item),
      undefined,
    );
  return line && { statement, line };
}

function latestPublishedEbit(
  input: TrailingTwelveMonthsInput,
  isWantedDocument: (statement: StatementFacts) => boolean,
): FoundEbit | undefined {
  const versions = input.statements
    .filter((statement) => !statement.receivedAt.isAfter(input.asOf) && isWantedDocument(statement))
    .sort((left, right) => right.version - left.version);
  for (const statement of versions) {
    const found = accumulatedEbit(statement, input.scope, 'LATEST');
    if (found) return found;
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
function previousYearToDateEbit(input: TrailingTwelveMonthsInput): FoundEbit | undefined {
  const comparative = accumulatedEbit(input.current, input.scope, 'PREVIOUS');
  if (comparative) return comparative;
  return latestPublishedEbit(
    input,
    (statement) =>
      statement.type === 'QUARTERLY' &&
      isSameQuarterOfPreviousYear(statement.referenceDate, input.current.referenceDate),
  );
}

function termOf(term: EbitTerm, { statement, line }: FoundEbit): EbitTermFacts {
  const { type, referenceDate, version, receivedAt, link } = statement;
  return {
    term,
    value: line.value,
    document: { type, referenceDate, version, receivedAt, link },
    sources: line.sources,
  };
}

function calculateFromQuarterly(
  input: TrailingTwelveMonthsInput,
  yearToDate: FoundEbit,
): Result<EbitTtmWithTerms, MissingEbitTermsError> {
  const annual = annualEbit(input, yearToDate.line.periodStart);
  const previousYearToDate = previousYearToDateEbit(input);
  if (annual && previousYearToDate) {
    return ok({
      value: yearToDate.line.value.plus(annual.line.value).minus(previousYearToDate.line.value),
      terms: [
        termOf('ebitYtd', yearToDate),
        termOf('ebitAnnual', annual),
        termOf('ebitPreviousYtd', previousYearToDate),
      ],
    });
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
    return accumulatedEbit(statement, scope, 'LATEST')?.line.value;
  },

  calculate(input: TrailingTwelveMonthsInput): Result<Decimal, MissingEbitTermsError> {
    const result = TrailingTwelveMonthsCalculator.calculateWithTerms(input);
    return result.ok ? ok(result.value.value) : result;
  },

  /** RF-IND-05: o mesmo cálculo, com o valor, o documento e as contas de cada termo. */
  calculateWithTerms(
    input: TrailingTwelveMonthsInput,
  ): Result<EbitTtmWithTerms, MissingEbitTermsError> {
    const yearToDate = accumulatedEbit(input.current, input.scope, 'LATEST');
    if (input.current.type === 'ANNUAL') {
      return yearToDate
        ? ok({ value: yearToDate.line.value, terms: [termOf('ebitAnnual', yearToDate)] })
        : err(new MissingEbitTermsError(['ebitAnnual']));
    }
    if (!yearToDate) return err(new MissingEbitTermsError(['ebitYtd']));
    return calculateFromQuarterly(input, yearToDate);
  },
};
