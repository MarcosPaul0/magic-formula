import type { LocalDate } from '@mf/shared-kernel';

export interface DataStatusSnapshot {
  readonly lastSession: LocalDate | undefined;
  /** Maior `DT_RECEB` entre os ITR e DFP guardados. */
  readonly lastStatementReceivedAt: LocalDate | undefined;
  readonly lastStatementImportDate: LocalDate | undefined;
  readonly lastCadastreImportDate: LocalDate | undefined;
}

/** REG-02. */
export interface DataStatusReader {
  read(): Promise<DataStatusSnapshot>;
}
