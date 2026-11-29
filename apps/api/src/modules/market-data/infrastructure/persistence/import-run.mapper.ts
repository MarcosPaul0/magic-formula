import { ImportRun, type ImportRunStatus } from '../../domain/model/import-run.aggregate.js';
import { storedEnum } from './stored-enum.js';

const RUN_STATUSES: readonly ImportRunStatus[] = ['RUNNING', 'SUCCEEDED', 'FAILED'];
const SOURCE_RESULTS = [
  'PENDING',
  'RUNNING',
  'SUCCEEDED',
  'NOT_MODIFIED',
  'SKIPPED',
  'FAILED',
] as const;

export interface ImportRunRow {
  readonly id: string;
  readonly status: string;
  readonly startedAt: Date;
  readonly finishedAt: Date | null;
  readonly sources: readonly {
    readonly id: string;
    readonly source: string;
    readonly result: string;
    readonly message: string | null;
  }[];
}

export function toImportRun(row: ImportRunRow): ImportRun {
  return ImportRun.restore({
    id: row.id,
    status: storedEnum(row.status, RUN_STATUSES),
    startedAt: row.startedAt,
    finishedAt: row.finishedAt ?? undefined,
    sources: row.sources.map((source) => ({
      id: source.id,
      source: source.source,
      result: storedEnum(source.result, SOURCE_RESULTS),
      message: source.message ?? undefined,
    })),
  });
}
