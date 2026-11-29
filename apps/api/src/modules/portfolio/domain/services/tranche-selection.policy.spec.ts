import { describe, expect, it } from 'vitest';

import {
  aRankingForSelection,
  aRankingRow,
  rankingRows,
} from '../../../../../test/builders/ranking-for-selection.builder.js';
import type { RankingRow } from '../value-objects/ranking-for-selection.vo.js';
import { TrancheSelectionPolicy } from './tranche-selection.policy.js';

function tickersOf(rows: readonly RankingRow[]): readonly string[] {
  return rows.map((row) => row.ticker);
}

describe('RF-CAR-03 TrancheSelectionPolicy', () => {
  it('REC-02 takes the first rows by final position until the tranche size', () => {
    const ranking = aRankingForSelection({
      rows: [...rankingRows('AAAA3', 'BBBB3', 'CCCC3', 'DDDD3')].reverse(),
    });

    const selected = TrancheSelectionPolicy.select({
      ranking,
      heldCnpjs: [],
      excludedCnpjs: [],
      size: 3,
    });

    expect(tickersOf(selected)).toEqual(['AAAA3', 'BBBB3', 'CCCC3']);
  });

  it('REC-02 skips held companies, excluded companies, negative EBIT and rows without price', () => {
    const ranking = aRankingForSelection({
      rows: [
        aRankingRow({ ticker: 'HELD3', finalPosition: 1 }),
        aRankingRow({ ticker: 'NEGA3', finalPosition: 2, hasNegativeEbit: true }),
        aRankingRow({ ticker: 'NOPR3', finalPosition: 3, quote: undefined }),
        aRankingRow({ ticker: 'EXCL3', finalPosition: 4 }),
        aRankingRow({ ticker: 'GOOD3', finalPosition: 5 }),
        aRankingRow({ ticker: 'NEXT3', finalPosition: 6 }),
        aRankingRow({ ticker: 'LAST3', finalPosition: 7 }),
      ],
    });

    const selected = TrancheSelectionPolicy.select({
      ranking,
      heldCnpjs: ['cnpj-HELD3'],
      excludedCnpjs: ['cnpj-EXCL3'],
      size: 2,
    });

    expect(tickersOf(selected)).toEqual(['GOOD3', 'NEXT3']);
  });

  it('REC-02 skips recent results only when blockRecentResults is on', () => {
    const rows = [
      aRankingRow({ ticker: 'RECE3', finalPosition: 1, hasRecentResults: true }),
      aRankingRow({ ticker: 'GOOD3', finalPosition: 2 }),
    ];

    const blocked = TrancheSelectionPolicy.select({
      ranking: aRankingForSelection({ blockRecentResults: true, rows }),
      heldCnpjs: [],
      excludedCnpjs: [],
      size: 2,
    });
    const allowed = TrancheSelectionPolicy.select({
      ranking: aRankingForSelection({ blockRecentResults: false, rows }),
      heldCnpjs: [],
      excludedCnpjs: [],
      size: 2,
    });

    expect(tickersOf(blocked)).toEqual(['GOOD3']);
    expect(tickersOf(allowed)).toEqual(['RECE3', 'GOOD3']);
  });

  it('REC-02 keeps walking down the ranking when the top companies are all held', () => {
    const ranking = aRankingForSelection();

    const selected = TrancheSelectionPolicy.select({
      ranking,
      heldCnpjs: [
        'cnpj-AAAA3',
        'cnpj-BBBB3',
        'cnpj-CCCC3',
        'cnpj-DDDD3',
        'cnpj-EEEE3',
        'cnpj-FFFF3',
      ],
      excludedCnpjs: [],
      size: 3,
    });

    expect(tickersOf(selected)).toEqual(['GGGG3', 'HHHH3', 'IIII3']);
  });

  it('REC-09 returns every eligible company when fewer than the tranche size remain', () => {
    const ranking = aRankingForSelection({
      rows: [
        ...rankingRows('AAAA3', 'BBBB3', 'CCCC3', 'DDDD3'),
        aRankingRow({ ticker: 'NEGA3', finalPosition: 5, hasNegativeEbit: true }),
      ],
    });

    const selected = TrancheSelectionPolicy.select({
      ranking,
      heldCnpjs: ['cnpj-BBBB3'],
      excludedCnpjs: [],
      size: 6,
    });

    expect(tickersOf(selected)).toEqual(['AAAA3', 'CCCC3', 'DDDD3']);
  });
});
