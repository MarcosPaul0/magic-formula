export interface GetCompanyCalculationQuery {
  readonly ticker: string;
  /** Indefinido: o snapshot mais recente (DET-06). */
  readonly snapshotId?: string | undefined;
}
