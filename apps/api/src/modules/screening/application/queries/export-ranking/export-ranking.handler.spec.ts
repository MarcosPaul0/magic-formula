import { beforeEach, describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import {
  aRankedCompany,
  aRankingSnapshot,
} from '../../../../../../test/builders/ranking-snapshot.builder.js';
import { InMemoryRankingSnapshotReader } from '../../../../../../test/fakes/in-memory-ranking-snapshot.reader.js';
import { RecordingRankingExporter } from '../../../../../../test/fakes/recording-ranking.exporter.js';
import type { RankingSnapshot } from '../../../domain/model/ranking-snapshot.aggregate.js';
import type { RankingSnapshotReader } from '../../ports/ranking-snapshot-reader.port.js';
import { ExportRankingHandler } from './export-ranking.handler.js';

const SNAPSHOT = aRankingSnapshot({
  id: 'snapshot-1',
  asOf: localDate('2026-10-30'),
  companies: [
    aRankedCompany({ ticker: 'WEGE3', finalPosition: 1 }),
    aRankedCompany({ ticker: 'VALE3', finalPosition: 2 }),
    aRankedCompany({ ticker: 'ITUB4', finalPosition: 3 }),
  ],
});

/** Reader que devolve as linhas fora de ordem, como um SQL sem ORDER BY. */
function shuffledReader(snapshots: readonly RankingSnapshot[]): RankingSnapshotReader {
  const inner = new InMemoryRankingSnapshotReader(snapshots);
  return {
    list: () => inner.list(),
    findLatest: () => inner.findLatest(),
    findCompany: (snapshotId, ticker) => inner.findCompany(snapshotId, ticker),
    positionHistory: (ticker) => inner.positionHistory(ticker),
    findById: async (snapshotId) => {
      const snapshot = await inner.findById(snapshotId);
      return snapshot && { ...snapshot, companies: [...snapshot.companies].reverse() };
    },
  };
}

describe('RF-EXP-01 ExportRankingHandler', () => {
  let exporter: RecordingRankingExporter;
  let handler: ExportRankingHandler;

  beforeEach(() => {
    exporter = new RecordingRankingExporter();
    handler = new ExportRankingHandler(shuffledReader([SNAPSHOT]), exporter);
  });

  it('EXP-07 hands the rows to the exporter in final position order', async () => {
    await handler.execute({ snapshotId: 'snapshot-1', format: 'csv' });

    expect(exporter.exported[0]?.snapshot.companies.map(({ ticker }) => ticker)).toEqual([
      'WEGE3',
      'VALE3',
      'ITUB4',
    ]);
  });

  it('EXP-01 names the CSV file after the as-of date and returns the exported content', async () => {
    const result = await handler.execute({ snapshotId: 'snapshot-1', format: 'csv' });

    if (!result.ok) throw result.error;
    expect(result.value.fileName).toBe('ranking-2026-10-30.csv');
    expect(result.value.contentType).toBe('test/csv');
    expect(new TextDecoder().decode(result.value.content)).toBe('WEGE3\nVALE3\nITUB4');
    expect(exporter.exported[0]?.format).toBe('csv');
  });

  it('EXP-02 names the XLSX file after the as-of date', async () => {
    const result = await handler.execute({ snapshotId: 'snapshot-1', format: 'xlsx' });

    if (!result.ok) throw result.error;
    expect(result.value.fileName).toBe('ranking-2026-10-30.xlsx');
    expect(exporter.exported[0]?.format).toBe('xlsx');
  });

  it('SNP-13 refuses to export an unknown snapshot without calling the exporter', async () => {
    const result = await handler.execute({ snapshotId: 'missing', format: 'csv' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('RANKING_SNAPSHOT_NOT_FOUND');
    expect(exporter.exported).toEqual([]);
  });
});
