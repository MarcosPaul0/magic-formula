import { describe, expect, it } from 'vitest';

import { Decimal } from '@mf/shared-kernel';

import {
  aRankableCompany,
  rankableCompanies,
} from '../../../../../test/builders/rankable-company.builder.js';
import { MagicFormulaRanker, type RankableCompany } from './magic-formula.ranker.js';

function byTicker(rows: ReturnType<typeof MagicFormulaRanker.rank>) {
  return Object.fromEntries(rows.map((row) => [row.ticker, row.positions]));
}

/** 03 §3, Caso 1. */
function caseOne(): readonly RankableCompany[] {
  return [
    aRankableCompany({ ticker: 'A', returnOnCapital: '0.5', earningsYield: '0.06' }),
    aRankableCompany({ ticker: 'B', returnOnCapital: '0.3', earningsYield: '0.12' }),
    aRankableCompany({ ticker: 'C', returnOnCapital: '0.2', earningsYield: '0.1' }),
    aRankableCompany({ ticker: 'D', returnOnCapital: '0.1', earningsYield: '0.08' }),
    aRankableCompany({ ticker: 'E', returnOnCapital: '0.4', earningsYield: '0.04' }),
  ];
}

describe('MagicFormulaRanker', () => {
  describe('RNK-01 position by return on capital', () => {
    it('RNK-01 gives 1 to the highest ROC and ties the same position with the min method', () => {
      const companies = [
        aRankableCompany({ ticker: 'W', returnOnCapital: '0.4' }),
        aRankableCompany({ ticker: 'X', returnOnCapital: '0.3' }),
        aRankableCompany({ ticker: 'Y', returnOnCapital: '0.3' }),
        aRankableCompany({ ticker: 'Z', returnOnCapital: '0.1' }),
      ];

      const positions = byTicker(MagicFormulaRanker.rank(companies));

      expect(
        [positions.W, positions.X, positions.Y, positions.Z].map((p) => p?.rocPosition),
      ).toEqual([1, 2, 2, 4]);
    });

    it('RNK-01 gives position 1 to every company when all share the same ROC', () => {
      const companies = ['A', 'B', 'C'].map((ticker, index) =>
        aRankableCompany({ ticker, returnOnCapital: '0.2', earningsYield: String(index + 1) }),
      );

      const rows = MagicFormulaRanker.rank(companies);

      expect(rows.map((row) => row.positions.rocPosition)).toEqual([1, 1, 1]);
    });
  });

  describe('RNK-02 position by earnings yield', () => {
    it('RNK-02 gives 1 to the highest EY and ties the same position with the min method', () => {
      const companies = [
        aRankableCompany({ ticker: 'W', earningsYield: '0.05' }),
        aRankableCompany({ ticker: 'X', earningsYield: '0.2' }),
        aRankableCompany({ ticker: 'Y', earningsYield: '0.2' }),
        aRankableCompany({ ticker: 'Z', earningsYield: '0.2' }),
      ];

      const positions = byTicker(MagicFormulaRanker.rank(companies));

      expect(
        [positions.X, positions.Y, positions.Z, positions.W].map((p) => p?.eyPosition),
      ).toEqual([1, 1, 1, 4]);
    });
  });

  describe('RNK-03 combined rank', () => {
    it('RNK-03 sums the ROC position and the EY position', () => {
      const rows = MagicFormulaRanker.rank(caseOne());

      for (const row of rows) {
        expect(row.positions.combinedRank).toBe(
          row.positions.rocPosition + row.positions.eyPosition,
        );
      }
      expect(byTicker(rows).D).toMatchObject({ rocPosition: 5, eyPosition: 3, combinedRank: 8 });
    });
  });

  describe('RNK-04 order and tie-breaks', () => {
    it('RNK-04 orders by combined rank ascending', () => {
      const rows = MagicFormulaRanker.rank(caseOne());

      expect(rows.map((row) => row.positions.combinedRank)).toEqual([4, 5, 6, 7, 8]);
    });

    it('RNK-04 breaks a combined rank tie by the higher EY', () => {
      const companies = [
        aRankableCompany({ ticker: 'X', returnOnCapital: '0.2', earningsYield: '0.1' }),
        aRankableCompany({ ticker: 'Y', returnOnCapital: '0.1', earningsYield: '0.2' }),
      ];

      const rows = MagicFormulaRanker.rank(companies);

      expect(rows.map((row) => row.ticker)).toEqual(['Y', 'X']);
    });

    it('RNK-04 breaks each combined rank tie by the higher EY before the ticker', () => {
      const companies = [
        aRankableCompany({ ticker: 'P', returnOnCapital: '0.1', earningsYield: '0.3' }),
        aRankableCompany({ ticker: 'Q', returnOnCapital: '0.3', earningsYield: '0.1' }),
        aRankableCompany({ ticker: 'R', returnOnCapital: '0.2', earningsYield: '0.1' }),
        aRankableCompany({ ticker: 'S', returnOnCapital: '0.2', earningsYield: '0.2' }),
      ];

      const rows = MagicFormulaRanker.rank(companies);

      // Q: 1 + 3 = 4, R: 2 + 3 = 5, S: 2 + 2 = 4, P: 4 + 1 = 5.
      expect(rows.map((row) => row.ticker)).toEqual(['S', 'Q', 'P', 'R']);
    });

    it('RNK-04 breaks a full tie by the ticker in alphabetical order', () => {
      const companies = ['VALE3', 'ABEV3', 'MGLU3'].map((ticker) =>
        aRankableCompany({ ticker, returnOnCapital: '0.2', earningsYield: '0.1' }),
      );

      const rows = MagicFormulaRanker.rank(companies);

      expect(rows.map((row) => row.ticker)).toEqual(['ABEV3', 'MGLU3', 'VALE3']);
    });
  });

  describe('RNK-05 final position and decile', () => {
    it('RNK-05 numbers the final positions 1..n without repetition, even with full ties', () => {
      const companies = ['C', 'A', 'B', 'D'].map((ticker) => aRankableCompany({ ticker }));

      const rows = MagicFormulaRanker.rank(companies);

      expect(rows.map((row) => row.positions.finalPosition)).toEqual([1, 2, 3, 4]);
    });

    it('RNK-05 sets the decile to ceil(10 × finalPosition / n)', () => {
      const rows = MagicFormulaRanker.rank(rankableCompanies(15));

      expect(rows.map((row) => row.positions.decile)).toEqual([
        1, 2, 2, 3, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10,
      ]);
    });

    it('RNK-05 gives final position 1 and decile 10 when n = 1', () => {
      const rows = MagicFormulaRanker.rank([aRankableCompany()]);

      expect(rows[0]?.positions).toMatchObject({ finalPosition: 1, decile: 10 });
    });

    it('RNK-05 returns no rows for an empty universe', () => {
      const rows = MagicFormulaRanker.rank([]);

      expect(rows).toEqual([]);
    });
  });

  describe('RNK-06 reference case 1 (03 §3)', () => {
    it('RNK-06 produces final positions A=2, B=1, C=3, D=5, E=4 and scores 5, 4, 6, 8, 7', () => {
      const positions = byTicker(MagicFormulaRanker.rank(caseOne()));

      expect(positions).toEqual({
        A: { rocPosition: 1, eyPosition: 4, combinedRank: 5, finalPosition: 2, decile: 4 },
        B: { rocPosition: 3, eyPosition: 1, combinedRank: 4, finalPosition: 1, decile: 2 },
        C: { rocPosition: 4, eyPosition: 2, combinedRank: 6, finalPosition: 3, decile: 6 },
        D: { rocPosition: 5, eyPosition: 3, combinedRank: 8, finalPosition: 5, decile: 10 },
        E: { rocPosition: 2, eyPosition: 5, combinedRank: 7, finalPosition: 4, decile: 8 },
      });
    });
  });

  describe('RNK-07 reference case 2 (03 §3)', () => {
    it('RNK-07 puts Y first and X second, both with score 3', () => {
      const companies = [
        aRankableCompany({ ticker: 'X', returnOnCapital: '0.2', earningsYield: '0.1' }),
        aRankableCompany({ ticker: 'Y', returnOnCapital: '0.1', earningsYield: '0.2' }),
      ];

      const positions = byTicker(MagicFormulaRanker.rank(companies));

      expect(positions.Y).toMatchObject({ combinedRank: 3, finalPosition: 1 });
      expect(positions.X).toMatchObject({ combinedRank: 3, finalPosition: 2 });
    });
  });

  describe('RNK-08 negative EBIT', () => {
    it('RNK-08 keeps a company with EBIT ≤ 0 where the formula puts it, marked ebit_negativo', () => {
      const companies = [
        aRankableCompany({ ticker: 'GOOD3', returnOnCapital: '0.3', earningsYield: '0.1' }),
        aRankableCompany({
          ticker: 'LOSS3',
          returnOnCapital: '-0.2',
          earningsYield: '-0.05',
          ebitTtm: '-10',
        }),
        aRankableCompany({
          ticker: 'ZERO3',
          returnOnCapital: '0',
          earningsYield: '0',
          ebitTtm: '0',
          markers: ['preco_estimado'],
        }),
      ];

      const rows = MagicFormulaRanker.rank(companies);

      expect(
        rows.map((row) => [row.ticker, row.positions.finalPosition, row.rankingMarkers]),
      ).toEqual([
        ['GOOD3', 1, []],
        ['ZERO3', 2, ['preco_estimado', 'ebit_negativo']],
        ['LOSS3', 3, ['ebit_negativo']],
      ]);
    });
  });

  describe('RNK-09 top 30', () => {
    it('RNK-09 takes the 30 lowest final positions without ebit_negativo', () => {
      const negative = aRankableCompany({
        ticker: 'T005',
        returnOnCapital: '996',
        earningsYield: '996',
        ebitTtm: '-1',
      });
      const companies = rankableCompanies(40).map((company) =>
        company.ticker === 'T005' ? negative : company,
      );

      const rows = MagicFormulaRanker.rank(companies);

      const top = rows.filter((row) => row.isTopRanked).map((row) => row.positions.finalPosition);
      expect(top).toEqual(
        Array.from({ length: 31 }, (_, index) => index + 1).filter((p) => p !== 5),
      );
      expect(rows.find((row) => row.ticker === 'T005')?.isTopRanked).toBe(false);
    });

    it('RNK-09 keeps a company with resultado_recente in the top 30', () => {
      const companies = [
        ...rankableCompanies(35).slice(1),
        aRankableCompany({
          ticker: 'T001',
          returnOnCapital: '1000',
          earningsYield: '1000',
          markers: ['resultado_recente'],
        }),
      ];

      const rows = MagicFormulaRanker.rank(companies);

      expect(rows[0]).toMatchObject({
        ticker: 'T001',
        isTopRanked: true,
        rankingMarkers: ['resultado_recente'],
      });
      expect(rows.filter((row) => row.isTopRanked)).toHaveLength(30);
    });
  });

  describe('RNK-10 fewer than 30 eligible', () => {
    it('RNK-10 puts every company without ebit_negativo in the top 30', () => {
      const companies = [
        ...rankableCompanies(12),
        aRankableCompany({
          ticker: 'LOSS3',
          ebitTtm: '-5',
          returnOnCapital: '-1',
          earningsYield: '-1',
        }),
      ];

      const rows = MagicFormulaRanker.rank(companies);

      expect(rows.filter((row) => row.isTopRanked).map((row) => row.ticker)).toEqual(
        rankableCompanies(12).map((company) => company.ticker),
      );
      expect(rows.at(-1)).toMatchObject({ ticker: 'LOSS3', isTopRanked: false });
    });
  });

  describe('RNK-11 decimal arithmetic', () => {
    it('RNK-11 tells apart indicators that differ beyond the precision of a number', () => {
      const companies = [
        aRankableCompany({ ticker: 'A', returnOnCapital: '0.1', earningsYield: '0.1' }),
        aRankableCompany({
          ticker: 'B',
          returnOnCapital: '0.1000000000000000000000000001',
          earningsYield: '0.1000000000000000000000000001',
        }),
      ];

      const rows = MagicFormulaRanker.rank(companies);

      expect(
        rows.map((row) => [row.ticker, row.positions.rocPosition, row.positions.eyPosition]),
      ).toEqual([
        ['B', 1, 1],
        ['A', 2, 2],
      ]);
      expect(rows[0]?.returnOnCapital).toBeInstanceOf(Decimal);
      expect(rows[0]?.earningsYield.toString()).toBe('0.1000000000000000000000000001');
    });
  });

  describe('RNK-12 input order', () => {
    it('RNK-12 produces the same rows in the same order whatever the input order', () => {
      const companies = [
        ...caseOne(),
        aRankableCompany({ ticker: 'F', returnOnCapital: '0.2', earningsYield: '0.1' }),
        aRankableCompany({ ticker: 'G', returnOnCapital: '0.2', earningsYield: '0.1' }),
      ];
      const reversed = [...companies].reverse();
      const shuffled = [3, 6, 0, 5, 1, 4, 2]
        .map((index) => companies[index])
        .filter((c): c is RankableCompany => c !== undefined);

      const rows = MagicFormulaRanker.rank(companies);

      expect(MagicFormulaRanker.rank(reversed)).toEqual(rows);
      expect(MagicFormulaRanker.rank(shuffled)).toEqual(rows);
    });
  });

  it('carries every other field of the input row', () => {
    const company = { ...aRankableCompany({ ticker: 'WEGE3' }), cnpj: '84429695000111' };

    const [row] = MagicFormulaRanker.rank([company]);

    expect(row?.cnpj).toBe('84429695000111');
  });
});
