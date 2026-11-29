import type { LocalDate } from '@mf/shared-kernel';

export interface CalculateRankingCommand {
  /** Indefinida: vale o último pregão importado (SNP-10). */
  readonly asOf?: LocalDate | undefined;
}
