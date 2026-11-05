import { describe, expect, it } from 'vitest';

import {
  CalculateRankingRequestSchema,
  RankedCompanySchema,
  RankingExportQuerySchema,
  RankingMarkerSchema,
  RankingSnapshotListSchema,
  RankingSnapshotSchema,
} from './ranking-snapshot.dto.js';

const aDocument = {
  type: 'QUARTERLY',
  referenceDate: '2026-06-30',
  version: 1,
  receivedAt: '2026-08-12',
  link: 'https://www.rad.cvm.gov.br/ENET/frmExibirArquivoIPEExterno.aspx?NumeroProtocoloEntrega=1',
};

const positions = { rocPosition: 1, eyPosition: 2, combinedRank: 3, finalPosition: 1, decile: 1 };

const aCompany = {
  ...positions,
  ticker: 'WEGE3',
  cnpj: '84429695000111',
  name: 'WEG SA',
  sector: 'Bens Industriais',
  returnOnCapital: '0.3',
  earningsYield: '0.15',
  marketCap: '2040000000',
  liquidity: '2000000',
  markers: ['resultado_recente', 'ebit_negativo'],
  isTopRanked: true,
  memory: {
    accounts: [
      {
        usedFor: 'ebitYtd',
        accountCode: '3.05',
        description: 'EBIT',
        value: '3805395000',
        document: aDocument,
      },
    ],
    prices: [
      {
        ticker: 'WEGE3',
        shareClass: 'ON',
        price: '46.16',
        tradeDate: '2026-10-27',
        outstandingShares: '4195000000',
      },
    ],
    ebitTerms: [{ term: 'ebitYtd', value: '3805395000', document: aDocument }],
    steps: [{ name: 'earningsYield', formula: 'EBIT LTM / EV', value: '0.15' }],
    positions,
  },
};

const aSummary = {
  id: '0b4f6e8a-3c1d-4a2b-9e7f-1a2b3c4d5e6f',
  asOf: '2026-10-30',
  createdAt: '2026-11-04T12:00:00.000Z',
  algorithmVersion: '1.0.0',
  universeSize: 1,
};

const aSnapshot = {
  ...aSummary,
  contentHash: 'a'.repeat(64),
  parameters: {
    values: {
      minDailyLiquidity: '1000000',
      liquidityWindowSessions: 42,
      minMarketCap: '1000000000',
      maxStatementAgeDays: 200,
      recentResultsDays: 7,
      blockRecentResults: true,
      floorNegativeWorkingCapital: true,
      includeLeasesInDebt: false,
      includeMinorityInterestInEv: false,
      maxSessionsWithoutTrade: 5,
      excludeJudicialRecovery: true,
      excludedSectors: ['FINANCIAL', 'UTILITIES'],
    },
    parameters: [],
  },
  companies: [aCompany],
};

describe('SNP-02 ranking snapshot contracts', () => {
  it('SNP-02 accepts a complete snapshot', () => {
    expect(RankingSnapshotSchema.safeParse(aSnapshot).success).toBe(true);
  });

  it.each(Object.keys(aCompany))('SNP-02 requires the row field %s', (field) => {
    const company = Object.fromEntries(Object.entries(aCompany).filter(([name]) => name !== field));

    expect(RankedCompanySchema.safeParse(company).success).toBe(false);
  });

  it.each(['id', 'asOf', 'createdAt', 'algorithmVersion', 'universeSize', 'contentHash'])(
    'SNP-02 requires the snapshot field %s',
    (field) => {
      const snapshot = Object.fromEntries(
        Object.entries(aSnapshot).filter(([name]) => name !== field),
      );

      expect(RankingSnapshotSchema.safeParse(snapshot).success).toBe(false);
    },
  );

  it('SNP-02 accepts a row without sector and a price without trade date', () => {
    const company = {
      ...aCompany,
      sector: null,
      memory: {
        ...aCompany.memory,
        prices: [{ ...aCompany.memory.prices[0], tradeDate: null }],
      },
    };

    expect(RankedCompanySchema.safeParse(company).success).toBe(true);
  });

  it.each([0.15, '1e21', 'abc', ''])('SNP-02 refuses %s as a decimal', (earningsYield) => {
    expect(RankedCompanySchema.safeParse({ ...aCompany, earningsYield }).success).toBe(false);
  });

  it('SNP-02 refuses an unknown marker and knows ebit_negativo', () => {
    expect(RankedCompanySchema.safeParse({ ...aCompany, markers: ['outro'] }).success).toBe(false);
    expect(RankingMarkerSchema.options).toContain('ebit_negativo');
    expect(RankingMarkerSchema.options).toContain('resultado_recente');
  });

  it('SNP-03 refuses an algorithm version outside semver', () => {
    const snapshot = { ...aSnapshot, algorithmVersion: 'v1' };

    expect(RankingSnapshotSchema.safeParse(snapshot).success).toBe(false);
  });

  it('SNP-04 refuses a content hash that is not SHA-256 in hexadecimal', () => {
    const snapshot = { ...aSnapshot, contentHash: 'abc' };

    expect(RankingSnapshotSchema.safeParse(snapshot).success).toBe(false);
  });

  it('SNP-11 accepts a snapshot without rows', () => {
    const snapshot = { ...aSnapshot, universeSize: 0, companies: [] };

    expect(RankingSnapshotSchema.safeParse(snapshot).success).toBe(true);
  });

  it('SNP-12 accepts the list of summaries', () => {
    expect(RankingSnapshotListSchema.safeParse([aSummary, aSummary]).success).toBe(true);
    expect(RankingSnapshotListSchema.safeParse([{ ...aSummary, createdAt: 'ontem' }]).success).toBe(
      false,
    );
  });

  it('SNP-10 accepts a request without asOf, and SNP-08 a date only in ISO format', () => {
    expect(CalculateRankingRequestSchema.parse({})).toEqual({});
    expect(CalculateRankingRequestSchema.parse({ asOf: '2026-10-30' })).toEqual({
      asOf: '2026-10-30',
    });
    expect(CalculateRankingRequestSchema.safeParse({ asOf: '30/10/2026' }).success).toBe(false);
  });

  it('EXP-08 accepts csv and xlsx and refuses any other format', () => {
    expect(RankingExportQuerySchema.parse({ format: 'csv' })).toEqual({ format: 'csv' });
    expect(RankingExportQuerySchema.parse({ format: 'xlsx' })).toEqual({ format: 'xlsx' });
    expect(RankingExportQuerySchema.safeParse({ format: 'pdf' }).success).toBe(false);
    expect(RankingExportQuerySchema.safeParse({}).success).toBe(false);
  });
});
