import type { Cnpj, LocalDate } from '@mf/shared-kernel';

import type { FinancialStatement, StatementType } from '../model/financial-statement.aggregate.js';

/** Um documento da CVM, com todas as suas versões. */
export interface StatementDocumentKey {
  readonly cnpj: Cnpj;
  readonly referenceDate: LocalDate;
  readonly type: StatementType;
}

export interface FinancialStatementRepository {
  /**
   * Versões guardadas dos documentos, para a `StatementVersionPolicy`. Voltam só com o cabeçalho:
   * linhas e ações de um ZIP anual não precisam ir à memória para decidir a versão vigente.
   */
  findVersionsOfDocuments(
    documents: readonly StatementDocumentKey[],
  ): Promise<readonly FinancialStatement[]>;

  /** Grava o que veio e nunca apaga: versão sem linhas não remove as linhas guardadas (STM-05). */
  saveAll(statements: readonly FinancialStatement[]): Promise<void>;
}
