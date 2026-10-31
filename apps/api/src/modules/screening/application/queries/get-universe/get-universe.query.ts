import type { LocalDate } from '@mf/shared-kernel';

export interface GetUniverseQuery {
  /** Indefinida: vale o último pregão importado (API-02). */
  readonly asOf: LocalDate | undefined;
}
