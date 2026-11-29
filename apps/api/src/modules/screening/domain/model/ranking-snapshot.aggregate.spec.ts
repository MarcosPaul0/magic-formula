import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import {
  aRankedCompany,
  aRankingSnapshotProps,
  rankedCompanies,
} from '../../../../../test/builders/ranking-snapshot.builder.js';
import { aScreeningParameters } from '../../../../../test/builders/screening-parameters.builder.js';
import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import { RankingCalculated } from '../events/ranking-calculated.event.js';
import {
  AlgorithmVersion,
  CURRENT_ALGORITHM_VERSION,
} from '../value-objects/algorithm-version.vo.js';
import { RankedCompany } from './ranked-company.entity.js';
import { RankingSnapshot } from './ranking-snapshot.aggregate.js';

function created(props = aRankingSnapshotProps()): RankingSnapshot {
  const snapshot = RankingSnapshot.create(props);
  if (!snapshot.ok) throw snapshot.error;
  return snapshot.value;
}

/** Métodos do protótipo que não são getters nem os herdados de leitura. */
function mutatorsOf(prototype: object): readonly string[] {
  return Object.entries(Object.getOwnPropertyDescriptors(prototype))
    .filter(([name, descriptor]) => name !== 'constructor' && descriptor.get === undefined)
    .map(([name]) => name);
}

describe('RF-RNK-03 RankingSnapshot', () => {
  describe('SNP-01 creation', () => {
    it('SNP-01 keeps the as-of date, parameters, algorithm version, content hash, creation date and rows', () => {
      const parameters = aScreeningParameters({ recentResultsDays: 10 });
      const companies = rankedCompanies('WEGE3', 'VALE3', 'ABEV3');

      const snapshot = created(
        aRankingSnapshotProps({
          id: 'snapshot-9',
          asOf: localDate('2026-10-27'),
          parameters,
          contentHash: 'abc123',
          createdAt: new Date('2026-10-28T12:00:00.000Z'),
          companies,
        }),
      );

      expect(snapshot.id).toBe('snapshot-9');
      expect(snapshot.asOf.toString()).toBe('2026-10-27');
      expect(snapshot.parameters).toBe(parameters);
      expect(snapshot.algorithmVersion.value).toBe('1.0.0');
      expect(snapshot.contentHash).toBe('abc123');
      expect(snapshot.createdAt.toISOString()).toBe('2026-10-28T12:00:00.000Z');
      expect(snapshot.companies.map((company) => company.ticker)).toEqual([
        'WEGE3',
        'VALE3',
        'ABEV3',
      ]);
      expect(snapshot.universeSize).toBe(3);
    });

    it('SNP-01 records RankingCalculated with a serializable payload', () => {
      const snapshot = created(
        aRankingSnapshotProps({ id: 'snapshot-9', asOf: localDate('2026-10-27') }),
      );

      const events = snapshot.pullEvents();

      expect(events).toEqual([new RankingCalculated('snapshot-9', '2026-10-27', 2)]);
      expect(JSON.parse(JSON.stringify(events[0]))).toEqual({
        eventName: 'screening.ranking-calculated',
        snapshotId: 'snapshot-9',
        asOf: '2026-10-27',
        universeSize: 2,
      });
    });

    it('SNP-01 creates a snapshot with zero rows for an empty universe', () => {
      const snapshot = created(aRankingSnapshotProps({ companies: [] }));

      expect(snapshot.universeSize).toBe(0);
      expect(snapshot.companies).toEqual([]);
    });

    it('SNP-01 rejects rows whose final positions are not contiguous from 1', () => {
      const companies = [
        aRankedCompany({ ticker: 'WEGE3', finalPosition: 1 }),
        aRankedCompany({ ticker: 'VALE3', finalPosition: 3 }),
      ];

      const result = RankingSnapshot.create(aRankingSnapshotProps({ companies }));

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('RANKING_SNAPSHOT_INVALID');
      expect(result.error.message).toContain('a linha 2 tem a posição final 3');
    });

    it('SNP-01 rejects a ticker in more than one row', () => {
      const companies = [
        aRankedCompany({ ticker: 'WEGE3', finalPosition: 1 }),
        aRankedCompany({ ticker: 'WEGE3', finalPosition: 2 }),
      ];

      const result = RankingSnapshot.create(aRankingSnapshotProps({ companies }));

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('um ticker aparece em mais de uma linha');
    });

    it('SNP-01 restores a stored snapshot without recording events', () => {
      const snapshot = RankingSnapshot.restore(aRankingSnapshotProps());

      expect(snapshot.pullEvents()).toEqual([]);
      expect(snapshot.universeSize).toBe(2);
    });
  });

  describe('SNP-02 rows', () => {
    it('SNP-02 keeps every field of a row', () => {
      const positions = {
        rocPosition: 3,
        eyPosition: 1,
        combinedRank: 4,
        finalPosition: 1,
        decile: 2,
      };
      const row = aRankedCompany({
        ticker: 'WEGE3',
        cnpj: '84429695000111',
        name: 'WEG SA',
        sector: 'Bens Industriais',
        returnOnCapital: decimal('0.3'),
        earningsYield: decimal('0.12'),
        positions,
        marketCap: decimal('10040'),
        liquidity: decimal('2000000'),
        markers: ['resultado_recente', 'ebit_negativo'],
        isTopRanked: false,
      });

      const [company] = created(aRankingSnapshotProps({ companies: [row] })).companies;

      expect(company).toMatchObject({
        ticker: 'WEGE3',
        cnpj: '84429695000111',
        name: 'WEG SA',
        sector: 'Bens Industriais',
        positions,
        finalPosition: 1,
        markers: ['resultado_recente', 'ebit_negativo'],
        isTopRanked: false,
      });
      expect(company?.returnOnCapital.toString()).toBe('0.3');
      expect(company?.earningsYield.toString()).toBe('0.12');
      expect(company?.marketCap.toString()).toBe('10040');
      expect(company?.liquidity.toString()).toBe('2000000');
      expect(company?.memory.positions).toEqual(positions);
      expect(company?.memory.steps.map((step) => step.name)).toContain('earningsYield');
    });
  });

  describe('SNP-03 algorithm version', () => {
    it('SNP-03 stores the current algorithm version 1.0.0', () => {
      const snapshot = created();

      expect(CURRENT_ALGORITHM_VERSION).toBe('1.0.0');
      expect(snapshot.algorithmVersion.equals(AlgorithmVersion.current())).toBe(true);
      expect(snapshot.algorithmVersion.toString()).toBe('1.0.0');
    });

    it('SNP-03 accepts a semver version', () => {
      const version = AlgorithmVersion.create('1.2.10');

      expect(version.ok && version.value.value).toBe('1.2.10');
    });

    it.each(['1.0', 'v1.0.0', '1.0.0-beta', '01.0.0', ''])(
      'SNP-03 rejects the non-semver version "%s"',
      (value) => {
        const version = AlgorithmVersion.create(value);

        expect(version.ok).toBe(false);
        if (version.ok) return;
        expect(version.error.code).toBe('RANKING_ALGORITHM_VERSION_INVALID');
      },
    );
  });

  describe('SNP-07 immutability', () => {
    it('SNP-07 offers no operation that changes the snapshot or its rows', () => {
      expect(mutatorsOf(RankingSnapshot.prototype)).toEqual([]);
      expect(mutatorsOf(RankedCompany.prototype)).toEqual([]);
    });

    it('SNP-07 exposes the rows and their markers as read-only arrays', () => {
      const snapshot = created();
      const [company] = snapshot.companies;

      expect(Object.isFrozen(snapshot.companies)).toBe(true);
      expect(Object.isFrozen(company?.markers)).toBe(true);
      expect(() => {
        Reflect.apply(Array.prototype.push, snapshot.companies, [aRankedCompany()]);
      }).toThrow(TypeError);
      expect(snapshot.universeSize).toBe(2);
    });

    it('SNP-07 does not let the caller change the creation date', () => {
      const snapshot = created();

      snapshot.createdAt.setUTCFullYear(2000);

      expect(snapshot.createdAt.toISOString()).toBe('2026-10-30T21:00:00.000Z');
    });

    it('SNP-07 is not affected by later changes to the array it was created from', () => {
      const companies = [...rankedCompanies('WEGE3')];
      const snapshot = created(aRankingSnapshotProps({ companies }));

      companies.push(aRankedCompany({ ticker: 'VALE3', finalPosition: 2 }));

      expect(snapshot.universeSize).toBe(1);
    });
  });
});
