import type { LocalDate } from '@mf/shared-kernel';

import type { OutstandingShares, StatementFacts } from '../value-objects/statement-facts.vo.js';
import type { StatementScope } from '../value-objects/statement-line.vo.js';

export interface SelectedStatement {
  readonly statement: StatementFacts;
  readonly scope: StatementScope;
  /** AD-006: a versão vigente em `asOf` não tem linhas, então vale uma demonstração anterior. */
  readonly hasEmptyCurrentVersion: boolean;
  /** UNI-26: entrega da versão vigente, mesmo sem linhas; é dela que se mede o resultado recente. */
  readonly currentVersionReceivedAt: LocalDate;
  /** AD-010: composição da demonstração imediatamente anterior que a informa, até `asOf`. */
  readonly previousShares: OutstandingShares | undefined;
}

function compareNewestFirst(left: StatementFacts, right: StatementFacts): number {
  const byReferenceDate = right.referenceDate.compareTo(left.referenceDate);
  if (byReferenceDate !== 0) return byReferenceDate;
  if (left.type !== right.type) return left.type === 'ANNUAL' ? -1 : 1;
  return right.version - left.version;
}

/** PIT-06, 02 §1: a conta de ativo circulante consolidada decide o escopo de todos os termos. */
function scopeOf(statement: StatementFacts): StatementScope {
  const hasConsolidatedCurrentAssets = statement.lines.some(
    (line) =>
      line.figure === 'currentAssets' &&
      line.scope === 'CONSOLIDATED' &&
      line.periodOrder === 'LATEST',
  );
  return hasConsolidatedCurrentAssets ? 'CONSOLIDATED' : 'INDIVIDUAL';
}

/** RNF-PRE-03, 03 §0. */
export const CurrentStatementSelector = {
  select(statements: readonly StatementFacts[], asOf: LocalDate): SelectedStatement | undefined {
    const published = statements
      .filter((statement) => !statement.receivedAt.isAfter(asOf))
      .sort(compareNewestFirst);
    const [current] = published;
    const withLines = published.find((statement) => statement.lines.length > 0);
    if (!current || !withLines) return undefined;
    return {
      statement: withLines,
      scope: scopeOf(withLines),
      hasEmptyCurrentVersion: withLines !== current,
      currentVersionReceivedAt: current.receivedAt,
      previousShares: published.find(
        (statement) =>
          statement.referenceDate.isBefore(withLines.referenceDate) && statement.shares,
      )?.shares,
    };
  },
};
