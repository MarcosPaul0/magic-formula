import type { FinancialStatement } from '../model/financial-statement.aggregate.js';

function currentVersionOf(versions: readonly number[]): number | undefined {
  if (versions.length === 0) return undefined;
  return Math.max(...versions);
}

function groupByDocument(
  statements: readonly FinancialStatement[],
): readonly (readonly FinancialStatement[])[] {
  const groups = new Map<string, FinancialStatement[]>();
  for (const statement of statements) {
    const document = [statement.cnpj.value, statement.referenceDate, statement.type].join('|');
    groups.set(document, [...(groups.get(document) ?? []), statement]);
  }
  return [...groups.values()];
}

/** RF-ING-01 CA3 e 02 §1: vale a maior versão de cada documento; as anteriores continuam guardadas. */
export const StatementVersionPolicy = {
  /** `undefined` para lista vazia: não há vigente sem versão. */
  currentVersionOf,

  /** Recebe as versões de um mesmo documento. Só muda a marca; linhas e `receivedAt` ficam. */
  applyTo(statements: readonly FinancialStatement[]): void {
    const current = currentVersionOf(statements.map((statement) => statement.version));
    for (const statement of statements) {
      if (statement.version === current) statement.markAsCurrent();
      else statement.markAsSuperseded();
    }
  },

  /**
   * STM-05: decide a versão vigente sobre o que já está guardado mais o que chegou. Devolve o que
   * deve ser gravado; quando a mesma versão aparece nos dois lados, vale a que chegou.
   */
  reconcile(
    stored: readonly FinancialStatement[],
    incoming: readonly FinancialStatement[],
  ): readonly FinancialStatement[] {
    const statementsById = new Map([...stored, ...incoming].map((item) => [item.id, item]));
    const statements = [...statementsById.values()];
    for (const versions of groupByDocument(statements)) this.applyTo(versions);
    return statements;
  },
};
