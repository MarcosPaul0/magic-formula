import { describe, expect, it } from 'vitest';

import {
  compareDecimalStrings,
  matchesRankingSearch,
  pageLabel,
  RANKING_PAGE_SIZE,
  rankingComparators,
} from './ranking-table-model';

import { aRankedCompany } from '@/test/screening-api';

describe('RF-RNK-02 ranking table model', () => {
  it('WEB-08 finds a company by part of its ticker, ignoring case', () => {
    const weg = aRankedCompany({ ticker: 'WEGE3', name: 'WEG SA' });

    expect(matchesRankingSearch(weg, 'weg')).toBe(true);
    expect(matchesRankingSearch(weg, 'GE3')).toBe(true);
    expect(matchesRankingSearch(weg, 'vale')).toBe(false);
  });

  it('WEB-08 finds a company by its name, ignoring accents on either side', () => {
    const company = aRankedCompany({ ticker: 'SMTO3', name: 'São Martinho SA' });

    expect(matchesRankingSearch(company, 'sao martinho')).toBe(true);
    expect(matchesRankingSearch(company, 'MARTÍNHO')).toBe(true);
  });

  it('WEB-08 keeps every company when the search is blank', () => {
    expect(matchesRankingSearch(aRankedCompany(), '   ')).toBe(true);
  });

  it('WEB-07 compares decimal strings by value, with negatives and different lengths', () => {
    const values = ['0.3', '-0.12', '1.5', '0.25', '-1', '0', '10', '0.30001'];

    const sorted = [...values].sort(compareDecimalStrings);

    expect(sorted).toEqual(['-1', '-0.12', '0', '0.25', '0.3', '0.30001', '1.5', '10']);
    expect(compareDecimalStrings('0.30', '0.3')).toBe(0);
    expect(compareDecimalStrings('-0', '0')).toBe(0);
  });

  it('WEB-07 orders by EY ascending through the column comparator', () => {
    const rows = [
      aRankedCompany({ ticker: 'AAAA3', earningsYield: '0.2' }),
      aRankedCompany({ ticker: 'BBBB3', earningsYield: '0.15' }),
      aRankedCompany({ ticker: 'CCCC3', earningsYield: '0.9' }),
    ];

    const sorted = [...rows].sort(rankingComparators.earningsYield);

    expect(sorted.map((row) => row.ticker)).toEqual(['BBBB3', 'AAAA3', 'CCCC3']);
  });

  it('WEB-07 orders market cap, positions and names by value', () => {
    const small = aRankedCompany({
      ticker: 'SMAL3',
      name: 'Ébano SA',
      marketCap: '999999999.99',
      finalPosition: 2,
    });
    const large = aRankedCompany({
      ticker: 'LARG3',
      name: 'Alfa SA',
      marketCap: '1000000000',
      finalPosition: 10,
    });

    expect(rankingComparators.marketCap(small, large)).toBeLessThan(0);
    expect(rankingComparators.finalPosition(small, large)).toBeLessThan(0);
    expect(rankingComparators.name(large, small)).toBeLessThan(0);
  });

  it('WEB-07 puts a company without sector after the others', () => {
    const withSector = aRankedCompany({ sector: 'Varejo' });
    const withoutSector = aRankedCompany({ sector: null });

    expect(rankingComparators.sector(withoutSector, withSector)).toBeGreaterThan(0);
  });

  it('WEB-09 pages the table in 50 rows', () => {
    expect(RANKING_PAGE_SIZE).toBe(50);
  });

  it('WEB-09 labels the page as "Página X de Y"', () => {
    expect(pageLabel(0, 120)).toBe('Página 1 de 3');
    expect(pageLabel(2, 120)).toBe('Página 3 de 3');
    expect(pageLabel(0, 50)).toBe('Página 1 de 1');
    expect(pageLabel(0, 0)).toBe('Página 1 de 1');
  });
});
