/** REG-08 e REG-09: andamento por fonte, na ordem em que foram planejadas. */
export interface ImportRunReadModel {
  readonly id: string;
  readonly status: 'RUNNING' | 'SUCCEEDED' | 'FAILED';
  readonly startedAt: Date;
  readonly finishedAt: Date | undefined;
  readonly sources: readonly {
    readonly id: string;
    readonly source: string;
    readonly result: 'PENDING' | 'RUNNING' | 'SUCCEEDED' | 'NOT_MODIFIED' | 'SKIPPED' | 'FAILED';
    readonly message: string | undefined;
  }[];
}
