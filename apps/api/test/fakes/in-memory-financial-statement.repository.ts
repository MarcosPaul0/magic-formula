import type { FinancialStatement } from '../../src/modules/market-data/domain/model/financial-statement.aggregate.js';
import type {
  FinancialStatementRepository,
  StatementDocumentKey,
} from '../../src/modules/market-data/domain/repositories/financial-statement.repository.js';

function belongsTo(statement: FinancialStatement, document: StatementDocumentKey): boolean {
  return (
    statement.cnpj.equals(document.cnpj) &&
    statement.referenceDate.equals(document.referenceDate) &&
    statement.type === document.type
  );
}

export class InMemoryFinancialStatementRepository implements FinancialStatementRepository {
  readonly statements = new Map<string, FinancialStatement>();

  findVersionsOfDocuments(
    documents: readonly StatementDocumentKey[],
  ): Promise<readonly FinancialStatement[]> {
    const found = [...this.statements.values()].filter((statement) =>
      documents.some((document) => belongsTo(statement, document)),
    );
    return Promise.resolve(found);
  }

  saveAll(statements: readonly FinancialStatement[]): Promise<void> {
    for (const statement of statements) this.statements.set(statement.id, statement);
    return Promise.resolve();
  }
}
