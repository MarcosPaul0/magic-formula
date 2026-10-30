/** REG-02 a REG-05: datas em `YYYY-MM-DD`; a tela só formata. */
export interface DataStatusReadModel {
  /** REG-05: a tela mostra o estado vazio, e os alertas vêm desligados. */
  readonly isEmpty: boolean;
  readonly lastSession: string | undefined;
  readonly lastStatementReceivedAt: string | undefined;
  readonly lastCadastreImportDate: string | undefined;
  readonly isQuotesStale: boolean;
  readonly isStatementsStale: boolean;
}
