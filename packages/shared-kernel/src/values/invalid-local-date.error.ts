import { DomainError } from '../domain/domain-error.js';

export class InvalidLocalDateError extends DomainError {
  constructor(input: string) {
    super(
      'LOCAL_DATE_INVALID',
      `Data inválida: "${input}". Informe uma data existente no formato AAAA-MM-DD (ex.: 2026-10-28).`,
      { input },
    );
  }
}
