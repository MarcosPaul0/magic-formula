import type { LocalDate } from '../values/local-date.js';

/** patterns.md: o domínio nunca chama `new Date()`; o tempo entra pela aplicação via `Clock`. */
export interface Clock {
  /** Data de negócio (sem hora) usada como data-base. */
  today(): LocalDate;
  /** Instante técnico em UTC, só para infraestrutura (ex.: `createdAt`). */
  now(): Date;
}
