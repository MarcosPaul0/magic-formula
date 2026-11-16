export interface UseSubstituteCommand {
  readonly trancheNumber: number;
  /** Ação marcada "Não comprei" que a substituta repõe. */
  readonly skippedTicker: string;
}
