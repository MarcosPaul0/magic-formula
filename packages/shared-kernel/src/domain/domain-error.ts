export type DomainErrorDetails = Readonly<Record<string, unknown>>;

/**
 * patterns.md: erro esperado com `code` estável, `message` em pt-BR que diz o que fazer
 * e `details` opcional. Volta dentro de um `Result`; nunca é lançado.
 */
export abstract class DomainError extends Error {
  readonly code: string;
  readonly details: DomainErrorDetails | undefined;

  protected constructor(code: string, message: string, details?: DomainErrorDetails) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.details = details;
  }
}
