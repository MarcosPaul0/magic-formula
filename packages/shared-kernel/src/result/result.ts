import type { DomainError } from '../domain/domain-error.js';

export interface Ok<T> {
  readonly ok: true;
  readonly value: T;
}

export interface Err<E extends DomainError> {
  readonly ok: false;
  readonly error: E;
}

/** patterns.md: erros esperados voltam como `Result`; `throw` fica para bugs. */
export type Result<T, E extends DomainError = DomainError> = Ok<T> | Err<E>;

export const ok = <T>(value: T): Ok<T> => ({ ok: true, value });

export const err = <E extends DomainError>(error: E): Err<E> => ({ ok: false, error });
