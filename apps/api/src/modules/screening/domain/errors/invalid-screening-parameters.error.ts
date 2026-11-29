import { DomainError } from '@mf/shared-kernel';

/** CFG-03: a mensagem diz qual é a faixa, e nada é salvo. */
export class InvalidScreeningParametersError extends DomainError {
  constructor(parameter: string, label: string, range: string) {
    super(
      'SCREENING_INVALID_PARAMETERS',
      `Valor inválido para ${label}. Faixa permitida: ${range}.`,
      { parameter, range },
    );
  }
}
