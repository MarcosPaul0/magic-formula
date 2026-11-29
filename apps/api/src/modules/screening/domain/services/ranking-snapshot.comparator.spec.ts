import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import {
  aRankedCompany,
  aRankingSnapshot,
} from '../../../../../test/builders/ranking-snapshot.builder.js';
import type { RankingSnapshot } from '../model/ranking-snapshot.aggregate.js';
import { RankingSnapshotComparator } from './ranking-snapshot.comparator.js';

/** `T` marca a linha no Top 30; a posição é a ordem na lista. */
function snapshotOf(asOf: string, rows: readonly string[]): RankingSnapshot {
  return aRankingSnapshot({
    asOf: localDate(asOf),
    companies: rows.map((row, index) => {
      const [ticker = '', flag] = row.split(':');
      return aRankedCompany({ ticker, finalPosition: index + 1, isTopRanked: flag === 'T' });
    }),
  });
}

const FROM = snapshotOf('2026-07-31', ['A:T', 'B:T', 'C:T', 'D', 'E', 'X']);
const TO = snapshotOf('2026-10-30', ['D:T', 'A:T', 'B:T', 'E:T', 'Y:T', 'C']);

describe('RF-RNK-03 RankingSnapshotComparator', () => {
  it('CMP-01 lists who entered and who left the top 30', () => {
    const comparison = RankingSnapshotComparator.compare(FROM, TO);

    expect(comparison.enteredTopRanked).toEqual([
      { cnpj: 'cnpj-D', ticker: 'D', name: 'WEG SA', fromPosition: 4, toPosition: 1 },
      { cnpj: 'cnpj-E', ticker: 'E', name: 'WEG SA', fromPosition: 5, toPosition: 4 },
      { cnpj: 'cnpj-Y', ticker: 'Y', name: 'WEG SA', fromPosition: undefined, toPosition: 5 },
    ]);
    expect(comparison.leftTopRanked).toEqual([
      { cnpj: 'cnpj-C', ticker: 'C', name: 'WEG SA', fromPosition: 3, toPosition: 6 },
    ]);
  });

  it('CMP-01 gives the final position change of every company present in both', () => {
    const comparison = RankingSnapshotComparator.compare(FROM, TO);

    expect(comparison.movers.map((mover) => mover.ticker).sort()).toEqual([
      'A',
      'B',
      'C',
      'D',
      'E',
    ]);
  });

  it('CMP-01 lists a company that left the top 30 and the ranking as having left', () => {
    const to = snapshotOf('2026-10-30', ['B:T', 'C:T']);

    const comparison = RankingSnapshotComparator.compare(FROM, to);

    expect(comparison.leftTopRanked.map((company) => [company.ticker, company.toPosition])).toEqual(
      [['A', undefined]],
    );
  });

  it('CMP-01 matches a company by CNPJ when its representative ticker changes', () => {
    const from = aRankingSnapshot({
      companies: [aRankedCompany({ ticker: 'KLBN4', cnpj: 'cnpj-klabin', finalPosition: 1 })],
    });
    const to = aRankingSnapshot({
      companies: [
        aRankedCompany({ ticker: 'WEGE3', finalPosition: 1 }),
        aRankedCompany({ ticker: 'KLBN11', cnpj: 'cnpj-klabin', finalPosition: 2 }),
      ],
    });

    const comparison = RankingSnapshotComparator.compare(from, to);

    expect(comparison.movers).toEqual([
      {
        cnpj: 'cnpj-klabin',
        ticker: 'KLBN11',
        name: 'WEG SA',
        fromPosition: 1,
        toPosition: 2,
        variation: -1,
      },
    ]);
    expect(comparison.onlyInFrom.companies).toEqual([]);
  });

  it('CMP-02 computes the variation as from − to, positive when the company went up', () => {
    const comparison = RankingSnapshotComparator.compare(FROM, TO);

    const variationOf = (ticker: string) =>
      comparison.movers.find((mover) => mover.ticker === ticker)?.variation;
    expect(variationOf('D')).toBe(3);
    expect(variationOf('E')).toBe(1);
    expect(variationOf('A')).toBe(-1);
    expect(variationOf('C')).toBe(-3);
  });

  it('CMP-02 gives zero to a company that kept its position', () => {
    const comparison = RankingSnapshotComparator.compare(FROM, FROM);

    expect(comparison.movers.every((mover) => mover.variation === 0)).toBe(true);
    expect(comparison.enteredTopRanked).toEqual([]);
    expect(comparison.leftTopRanked).toEqual([]);
  });

  it('CMP-03 orders the changes by absolute variation descending, then by ticker', () => {
    const comparison = RankingSnapshotComparator.compare(FROM, TO);

    expect(comparison.movers.map((mover) => [mover.ticker, mover.variation])).toEqual([
      ['C', -3],
      ['D', 3],
      ['A', -1],
      ['B', -1],
      ['E', 1],
    ]);
  });

  it('CMP-04 lists apart the companies in only one of the snapshots, with its as-of date', () => {
    const comparison = RankingSnapshotComparator.compare(FROM, TO);

    expect(comparison.onlyInFrom.asOf.toString()).toBe('2026-07-31');
    expect(comparison.onlyInFrom.companies).toEqual([
      { cnpj: 'cnpj-X', ticker: 'X', name: 'WEG SA', fromPosition: 6, toPosition: undefined },
    ]);
    expect(comparison.onlyInTo.asOf.toString()).toBe('2026-10-30');
    expect(comparison.onlyInTo.companies).toEqual([
      { cnpj: 'cnpj-Y', ticker: 'Y', name: 'WEG SA', fromPosition: undefined, toPosition: 5 },
    ]);
    expect(comparison.movers.map((mover) => mover.ticker)).not.toContain('X');
  });
});
