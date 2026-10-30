import { DomainError } from '../domain/domain-error.js';

export class InvalidCnpjError extends DomainError {
  constructor(input: string) {
    super(
      'CNPJ_INVALID',
      `CNPJ inválido: "${input}". Informe os 14 caracteres com dígitos verificadores corretos (ex.: 84.429.695/0001-11).`,
      { input },
    );
  }
}
