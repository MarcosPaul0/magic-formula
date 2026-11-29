import { DomainError } from '@mf/shared-kernel';

/** REG-08: a tela consulta o andamento por um ID que não existe. */
export class ImportRunNotFoundError extends DomainError {
  constructor(runId: string) {
    super(
      'MARKET_DATA_RUN_NOT_FOUND',
      'A execução não existe. Inicie uma nova atualização em "Atualizar dados".',
      { runId },
    );
  }
}
