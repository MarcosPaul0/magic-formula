import { describe, expect, it } from 'vitest';

import { aRankingSnapshot } from '../../../../../../test/builders/ranking-snapshot.builder.js';
import { InMemoryRankingSnapshotReader } from '../../../../../../test/fakes/in-memory-ranking-snapshot.reader.js';
import { GetRankingSnapshotHandler } from './get-ranking-snapshot.handler.js';

const OLDER = aRankingSnapshot({ id: 'older', createdAt: new Date('2026-10-01T10:00:00.000Z') });
const LATEST = aRankingSnapshot({ id: 'latest', createdAt: new Date('2026-10-31T10:00:00.000Z') });

describe('RF-RNK-03 GetRankingSnapshotHandler', () => {
  const handler = new GetRankingSnapshotHandler(new InMemoryRankingSnapshotReader([LATEST, OLDER]));

  it('WEB-01 returns the most recent snapshot when no id is given', async () => {
    const result = await handler.execute({});

    if (!result.ok) throw result.error;
    expect(result.value.id).toBe('latest');
  });

  it('WEB-01 returns the requested snapshot with its rows, parameters and hash', async () => {
    const result = await handler.execute({ snapshotId: 'older' });

    if (!result.ok) throw result.error;
    expect(result.value).toMatchObject({
      id: 'older',
      asOf: '2026-10-30',
      createdAt: '2026-10-01T10:00:00.000Z',
      algorithmVersion: '1.0.0',
      universeSize: 2,
      contentHash: 'hash-1',
    });
    expect(result.value.parameters.values.minDailyLiquidity).toBe('1000000');
    expect(
      result.value.companies.map(({ ticker, finalPosition }) => [ticker, finalPosition]),
    ).toEqual([
      ['WEGE3', 1],
      ['VALE3', 2],
    ]);
  });

  it('WEB-01 exposes each row with decimals as strings and the calculation memory', async () => {
    const result = await handler.execute({ snapshotId: 'latest' });

    if (!result.ok) throw result.error;
    const [first] = result.value.companies;
    expect(first).toMatchObject({
      ticker: 'WEGE3',
      returnOnCapital: '0.3',
      earningsYield: '0.03',
      marketCap: '10040',
      liquidity: '2000000',
      rocPosition: 1,
      eyPosition: 1,
      combinedRank: 2,
      decile: 1,
      isTopRanked: true,
      markers: [],
    });
    expect(first?.memory.accounts).toContainEqual(
      expect.objectContaining({ usedFor: 'cash', accountCode: '1.01.01', value: '100' }),
    );
    expect(first?.memory.steps.find(({ name }) => name === 'earningsYield')?.value).toBe('0.03');
    expect(first?.memory.prices).toEqual([
      {
        ticker: 'WEGE3',
        shareClass: 'ON',
        price: '10.04',
        tradeDate: '2026-10-30',
        outstandingShares: '1000',
      },
    ]);
  });

  it('SNP-13 refuses an unknown snapshot id with a pt-BR message', async () => {
    const result = await handler.execute({ snapshotId: 'missing' });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('RANKING_SNAPSHOT_NOT_FOUND');
    expect(result.error.message).toBe(
      'O ranking missing não existe. Escolha outro na lista de rankings.',
    );
  });

  it('SNP-13 refuses the latest snapshot when none was calculated', async () => {
    const result = await new GetRankingSnapshotHandler(new InMemoryRankingSnapshotReader()).execute(
      {},
    );

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('RANKING_SNAPSHOT_NOT_FOUND');
    expect(result.error.message).toBe(
      'Nenhum ranking calculado ainda. Use "Calcular ranking" para criar o primeiro.',
    );
  });
});
