import { DomainError } from '@mf/shared-kernel';

export class InvalidImportTransitionError extends DomainError {
  constructor(subject: string, from: string, to: string) {
    super(
      'MARKET_DATA_INVALID_IMPORT_TRANSITION',
      `${subject} não pode passar de ${from} para ${to}. Inicie uma nova importação.`,
      { subject, from, to },
    );
  }
}
