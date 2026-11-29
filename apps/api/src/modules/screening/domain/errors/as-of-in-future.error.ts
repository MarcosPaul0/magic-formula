import { DomainError, type LocalDate } from '@mf/shared-kernel';

/** API-03. */
export class AsOfInFutureError extends DomainError {
  constructor(asOf: LocalDate, today: LocalDate) {
    super(
      'SCREENING_AS_OF_IN_FUTURE',
      `A data-base ${asOf.toString()} está no futuro. Escolha uma data até ${today.toString()}.`,
      { asOf: asOf.toString() },
    );
  }
}
