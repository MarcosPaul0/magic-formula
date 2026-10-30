import { DomainError } from '@mf/shared-kernel';

export class ImportRunSourceNotFoundError extends DomainError {
  constructor(sourceId: string) {
    super(
      'MARKET_DATA_RUN_SOURCE_NOT_FOUND',
      `A fonte ${sourceId} não faz parte desta execução. Inicie uma nova atualização.`,
      { sourceId },
    );
  }
}
