import { DomainError } from '@mf/shared-kernel';

/** DL-02. */
export class UpdateConflictError extends DomainError {
  constructor(runningRunId: string) {
    super(
      'MARKET_DATA_UPDATE_CONFLICT',
      'Já existe uma atualização em andamento. Aguarde o fim dela para iniciar outra.',
      { runningRunId },
    );
  }
}
