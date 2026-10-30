import type { FinancialStatement } from '../model/financial-statement.aggregate.js';

function currentVersionOf(versions: readonly number[]): number | undefined {
  if (versions.length === 0) return undefined;
  return Math.max(...versions);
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
};
