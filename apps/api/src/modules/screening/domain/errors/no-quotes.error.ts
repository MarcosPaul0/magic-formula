import { DomainError, type LocalDate } from '@mf/shared-kernel';

/** API-05. */
export class NoQuotesError extends DomainError {
  constructor(asOf: LocalDate) {
    super(
      'SCREENING_NO_QUOTES',
      `Não há cotação importada até ${asOf.toString()}. Importe as cotações em Dados.`,
      { asOf: asOf.toString() },
    );
  }
}
