import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import {
  aRankedCompany,
  aRankingSnapshotProps,
  rankedCompanies,
} from '../../../../../test/builders/ranking-snapshot.builder.js';
import { aScreeningParameters } from '../../../../../test/builders/screening-parameters.builder.js';
import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import type { CalculationMemory } from '../value-objects/calculation-memory.vo.js';
import { RankingContentSerializer } from './ranking-content.serializer.js';

/** Mesma memória, com as chaves de cada objeto na ordem inversa. */
function withReversedKeys(memory: CalculationMemory): CalculationMemory {
  const reverse = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(reverse);
    if (value === null || typeof value !== 'object' || !isPlain(value)) return value;
    return Object.fromEntries(
      Object.entries(value)
        .reverse()
        .map(([key, item]) => [key, reverse(item)]),
    );
  };
  const reversed = reverse(memory);
  if (!isMemory(reversed)) throw new Error('memória inválida');
  return reversed;
}

function isPlain(value: object): boolean {
  return Object.getPrototypeOf(value) === Object.prototype;
}

function isMemory(value: unknown): value is CalculationMemory {
  return typeof value === 'object' && value !== null && 'steps' in value;
}

describe('RNF-PRE-02 RankingContentSerializer', () => {
  it('SNP-04 serializes the same content to the same string', () => {
    const first = RankingContentSerializer.serialize(aRankingSnapshotProps());
    const second = RankingContentSerializer.serialize(aRankingSnapshotProps());

    expect(second).toBe(first);
  });

  it('SNP-04 ignores the id and the creation date', () => {
    const first = RankingContentSerializer.serialize(
      aRankingSnapshotProps({ id: 'snapshot-1', createdAt: new Date('2026-10-30T10:00:00Z') }),
    );
    const second = RankingContentSerializer.serialize(
      aRankingSnapshotProps({ id: 'snapshot-2', createdAt: new Date('2026-11-01T10:00:00Z') }),
    );

    expect(second).toBe(first);
    expect(first).not.toContain('snapshot-1');
    expect(first).not.toContain('2026-10-30T10');
  });

  it('SNP-04 does not depend on the key order of the objects in a row', () => {
    const row = aRankedCompany();
    const reordered = aRankedCompany({ memory: withReversedKeys(row.memory) });

    const first = RankingContentSerializer.serialize(aRankingSnapshotProps({ companies: [row] }));
    const second = RankingContentSerializer.serialize(
      aRankingSnapshotProps({ companies: [reordered] }),
    );

    expect(second).toBe(first);
  });

  it('SNP-04 writes decimals exactly, with toString, and keys in alphabetical order', () => {
    const row = aRankedCompany({ earningsYield: decimal('0.0000001') });

    const content = RankingContentSerializer.serialize(aRankingSnapshotProps({ companies: [row] }));

    expect(content).toContain('"earningsYield":"0.0000001"');
    expect(
      content.startsWith('{"algorithmVersion":"1.0.0","asOf":"2026-10-30","companies":['),
    ).toBe(true);
    expect(content).toContain('"minDailyLiquidity":"1000000"');
  });

  it('SNP-04 produces a different string when a parameter changes', () => {
    const defaults = RankingContentSerializer.serialize(aRankingSnapshotProps());
    const changed = RankingContentSerializer.serialize(
      aRankingSnapshotProps({ parameters: aScreeningParameters({ recentResultsDays: 8 }) }),
    );

    expect(changed).not.toBe(defaults);
  });

  it('SNP-04 produces a different string when the as-of date, a row or the row order changes', () => {
    const base = RankingContentSerializer.serialize(aRankingSnapshotProps());

    const variants = [
      aRankingSnapshotProps({ asOf: localDate('2026-10-29') }),
      aRankingSnapshotProps({
        companies: [aRankedCompany({ ticker: 'WEGE3', liquidity: decimal('2000001') })],
      }),
      aRankingSnapshotProps({ companies: rankedCompanies('VALE3', 'WEGE3') }),
    ].map((props) => RankingContentSerializer.serialize(props));

    expect(variants.every((variant) => variant !== base)).toBe(true);
    expect(new Set(variants).size).toBe(variants.length);
  });

  it('SNP-04 writes an undefined value as null so that it still counts', () => {
    const withSector = RankingContentSerializer.serialize(
      aRankingSnapshotProps({ companies: [aRankedCompany({ sector: 'Bens Industriais' })] }),
    );
    const withoutSector = RankingContentSerializer.serialize(
      aRankingSnapshotProps({ companies: [aRankedCompany({ sector: undefined })] }),
    );

    expect(withoutSector).toContain('"sector":null');
    expect(withoutSector).not.toBe(withSector);
  });
});
