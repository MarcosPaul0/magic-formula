import { beforeEach, describe, expect, it } from 'vitest';

import {
  aCompanyFacts,
  aStatementFacts,
} from '../../../../../../test/builders/company-facts.builder.js';
import { localDate } from '../../../../../../test/builders/dates.js';
import { aScreeningParameters } from '../../../../../../test/builders/screening-parameters.builder.js';
import { decimal } from '../../../../../../test/builders/statement-facts.builder.js';
import { aTickerFacts } from '../../../../../../test/builders/universe-candidate.builder.js';
import { FakeFundamentalsProvider } from '../../../../../../test/fakes/fake-fundamentals.provider.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { FixedStopwatch } from '../../../../../../test/fakes/fixed-stopwatch.js';
import { IdentityContentHasher } from '../../../../../../test/fakes/identity-content-hasher.js';
import { InMemoryDomainEventPublisher } from '../../../../../../test/fakes/in-memory-domain-event-publisher.js';
import { InMemoryRankingSnapshotRepository } from '../../../../../../test/fakes/in-memory-ranking-snapshot.repository.js';
import { InMemoryScreeningLogger } from '../../../../../../test/fakes/in-memory-screening.logger.js';
import { InMemoryScreeningParametersRepository } from '../../../../../../test/fakes/in-memory-screening-parameters.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { SequentialIdGenerator } from '../../../../../../test/fakes/sequential-id-generator.js';
import type { RankingSnapshot } from '../../../domain/model/ranking-snapshot.aggregate.js';
import { RankingContentSerializer } from '../../../domain/services/ranking-content.serializer.js';
import type { CompanyFacts } from '../../../domain/value-objects/company-facts.vo.js';
import { CalculateRankingUseCase } from './calculate-ranking.use-case.js';

const TODAY = localDate('2026-10-31');
const LAST_SESSION = localDate('2026-10-30');
const CREATED_AT = new Date('2026-10-31T15:00:00.000Z');

/** Mesmo balanço de `aStatementFacts()` (capital tangível 1000, EV ≈ 1e10) com outro EBIT. */
function company(cnpj: string, ticker: string, ebitTtm: string): CompanyFacts {
  return aCompanyFacts({
    cnpj,
    name: `Empresa ${ticker}`,
    tickers: [aTickerFacts({ ticker, lastClose: decimal('10000000') })],
    statement: aStatementFacts({ ebitTtm: decimal(ebitTtm) }),
  });
}

const WEG = company('84429695000111', 'WEGE3', '600');
const VALE = company('33592510000154', 'VALE3', '300');
const LOSS = company('07526557000100', 'PERD3', '-100');

describe('RF-RNK-03 CalculateRankingUseCase', () => {
  let fundamentals: FakeFundamentalsProvider;
  let parameters: InMemoryScreeningParametersRepository;
  let snapshots: InMemoryRankingSnapshotRepository;
  let events: InMemoryDomainEventPublisher;
  let logger: InMemoryScreeningLogger;
  let useCase: CalculateRankingUseCase;

  beforeEach(() => {
    fundamentals = new FakeFundamentalsProvider([VALE, LOSS, WEG], LAST_SESSION);
    parameters = new InMemoryScreeningParametersRepository();
    snapshots = new InMemoryRankingSnapshotRepository();
    events = new InMemoryDomainEventPublisher();
    logger = new InMemoryScreeningLogger();
    useCase = new CalculateRankingUseCase({
      fundamentals,
      parameters,
      snapshots,
      hasher: new IdentityContentHasher(),
      ids: new SequentialIdGenerator('snapshot'),
      clock: new FixedClock(TODAY, CREATED_AT),
      unitOfWork: new InlineUnitOfWork(),
      events,
      logger,
      stopwatch: new FixedStopwatch(42),
    });
  });

  function savedSnapshot(index = 0): RankingSnapshot {
    const snapshot = snapshots.snapshots[index];
    if (!snapshot) throw new Error(`snapshot ${String(index)} não foi salvo`);
    return snapshot;
  }

  it('SNP-01 saves a snapshot with as-of date, parameters, version, hash, creation date and rows', async () => {
    const stored = aScreeningParameters({ minDailyLiquidity: decimal('500000') });
    await parameters.save(stored);

    const result = await useCase.execute({ asOf: LAST_SESSION });

    expect(result).toEqual({ ok: true, value: { snapshotId: 'snapshot-001', isReused: false } });
    const snapshot = savedSnapshot();
    expect(snapshot.id).toBe('snapshot-001');
    expect(snapshot.asOf.toString()).toBe('2026-10-30');
    expect(snapshot.parameters.equals(stored)).toBe(true);
    expect(snapshot.algorithmVersion.value).toBe('1.0.0');
    expect(snapshot.contentHash).toBe(RankingContentSerializer.serialize(snapshot));
    expect(snapshot.createdAt).toEqual(CREATED_AT);
    expect(snapshot.companies.map(({ ticker }) => ticker)).toEqual(['WEGE3', 'VALE3', 'PERD3']);
    expect(snapshot.universeSize).toBe(3);
  });

  it('SNP-01 publishes RankingCalculated after saving', async () => {
    await useCase.execute({ asOf: LAST_SESSION });

    expect(events.published).toEqual([
      expect.objectContaining({
        eventName: 'screening.ranking-calculated',
        snapshotId: 'snapshot-001',
        asOf: '2026-10-30',
        universeSize: 3,
      }),
    ]);
  });

  it('SNP-02 stores every column of the row, its markers, the Top 30 flag and the memory', async () => {
    await useCase.execute({ asOf: LAST_SESSION });

    const [first, , last] = savedSnapshot().companies;
    expect(first?.ticker).toBe('WEGE3');
    expect(first?.cnpj).toBe('84429695000111');
    expect(first?.name).toBe('Empresa WEGE3');
    expect(first?.sector).toBe('Bens Industriais');
    expect(first?.returnOnCapital.toString()).toBe('0.6');
    expect(first?.positions).toEqual({
      rocPosition: 1,
      eyPosition: 1,
      combinedRank: 2,
      finalPosition: 1,
      decile: 4,
    });
    expect(first?.marketCap.toString()).toBe('10000000000');
    expect(first?.liquidity.toString()).toBe('2000000');
    expect(first?.markers).toEqual([]);
    expect(first?.isTopRanked).toBe(true);
    expect(first?.memory.positions).toEqual(first?.positions);
    expect(
      first?.memory.steps.find(({ name }) => name === 'returnOnCapital')?.value.toString(),
    ).toBe('0.6');
    const enterpriseValue = first?.memory.steps.find(({ name }) => name === 'enterpriseValue');
    const expectedYield = enterpriseValue && decimal('600').dividedBy(enterpriseValue.value);
    expect(expectedYield?.ok && first?.earningsYield.equals(expectedYield.value)).toBe(true);
    expect(first?.memory.steps.find(({ name }) => name === 'earningsYield')?.value.toString()).toBe(
      first?.earningsYield.toString(),
    );
    expect(last?.ticker).toBe('PERD3');
    expect(last?.markers).toEqual(['ebit_negativo']);
    expect(last?.isTopRanked).toBe(false);
    expect(last?.positions.finalPosition).toBe(3);
  });

  it('SNP-04 produces the same content hash when the calculation is repeated over the same data', async () => {
    await useCase.execute({ asOf: LAST_SESSION });
    const firstHash = savedSnapshot().contentHash;
    fundamentals.companies = [WEG, LOSS, VALE];
    snapshots.snapshots.length = 0;

    await useCase.execute({ asOf: LAST_SESSION });

    expect(savedSnapshot().id).toBe('snapshot-002');
    expect(savedSnapshot().contentHash).toBe(firstHash);
  });

  it('SNP-04 reuses the first snapshot on a second identical calculation', async () => {
    const first = await useCase.execute({ asOf: LAST_SESSION });
    const firstHash = savedSnapshot().contentHash;

    const second = await useCase.execute({ asOf: LAST_SESSION });

    expect(first).toEqual({ ok: true, value: { snapshotId: 'snapshot-001', isReused: false } });
    expect(second).toEqual({ ok: true, value: { snapshotId: 'snapshot-001', isReused: true } });
    expect(snapshots.snapshots).toHaveLength(1);
    expect(savedSnapshot().contentHash).toBe(firstHash);
  });

  it('SNP-05 returns the existing snapshot without saving or publishing again', async () => {
    await useCase.execute({ asOf: LAST_SESSION });

    const result = await useCase.execute({ asOf: LAST_SESSION });

    expect(result).toEqual({ ok: true, value: { snapshotId: 'snapshot-001', isReused: true } });
    expect(snapshots.snapshots.map(({ id }) => id)).toEqual(['snapshot-001']);
    expect(events.published).toHaveLength(1);
  });

  it('SNP-05 returns the snapshot a concurrent calculation saved between the lookup and the save', async () => {
    await useCase.execute({ asOf: LAST_SESSION });
    snapshots.isLookupBlind = true;

    const result = await useCase.execute({ asOf: LAST_SESSION });

    expect(result).toEqual({ ok: true, value: { snapshotId: 'snapshot-001', isReused: true } });
    expect(snapshots.snapshots.map(({ id }) => id)).toEqual(['snapshot-001']);
    expect(events.published).toHaveLength(1);
  });

  it('SNP-06 creates a new snapshot when a parameter changes the content hash', async () => {
    await useCase.execute({ asOf: LAST_SESSION });
    await parameters.save(aScreeningParameters({ minDailyLiquidity: decimal('500000') }));

    const result = await useCase.execute({ asOf: LAST_SESSION });

    expect(result).toEqual({ ok: true, value: { snapshotId: 'snapshot-002', isReused: false } });
    expect(snapshots.snapshots).toHaveLength(2);
    expect(savedSnapshot(1).contentHash).not.toBe(savedSnapshot(0).contentHash);
    expect(events.published).toHaveLength(2);
  });

  it('SNP-08 refuses an as-of date after today without creating a snapshot', async () => {
    const result = await useCase.execute({ asOf: localDate('2026-11-01') });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('SCREENING_AS_OF_IN_FUTURE');
    expect(result.error.message).toBe(
      'A data-base 2026-11-01 está no futuro. Escolha uma data até 2026-10-31.',
    );
    expect(snapshots.snapshots).toEqual([]);
    expect(fundamentals.queries).toEqual([]);
    expect(events.published).toEqual([]);
    expect(logger.rankingEntries).toEqual([]);
  });

  it('SNP-09 refuses an as-of date without a quote up to it, without creating a snapshot', async () => {
    const result = await useCase.execute({ asOf: localDate('2026-10-29') });

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('SCREENING_NO_QUOTES');
    expect(result.error.message).toBe(
      'Não há cotação importada até 2026-10-29. Importe as cotações em Dados.',
    );
    expect(snapshots.snapshots).toEqual([]);
    expect(events.published).toEqual([]);
  });

  it('SNP-09 refuses an omitted as-of date when no quote was imported', async () => {
    fundamentals.lastSession = undefined;

    const result = await useCase.execute({});

    if (result.ok) throw new Error('deveria recusar');
    expect(result.error.code).toBe('SCREENING_NO_QUOTES');
    expect(snapshots.snapshots).toEqual([]);
  });

  it('SNP-10 uses the last imported session when the as-of date is omitted', async () => {
    const result = await useCase.execute({});

    expect(result.ok).toBe(true);
    expect(savedSnapshot().asOf.toString()).toBe('2026-10-30');
    expect(fundamentals.queries.map(({ asOf }) => asOf.toString())).toEqual(['2026-10-30']);
  });

  it('SNP-11 saves a snapshot with zero rows when no company is eligible', async () => {
    fundamentals.companies = [];

    const result = await useCase.execute({ asOf: LAST_SESSION });

    expect(result).toEqual({ ok: true, value: { snapshotId: 'snapshot-001', isReused: false } });
    expect(savedSnapshot().companies).toEqual([]);
    expect(savedSnapshot().universeSize).toBe(0);
  });

  it('SNP-15 logs ranking.calculated with as-of date, id, universe size, duration and reuse', async () => {
    await useCase.execute({ asOf: LAST_SESSION });
    await useCase.execute({ asOf: LAST_SESSION });

    expect(logger.rankingEntries).toEqual([
      {
        asOf: '2026-10-30',
        snapshotId: 'snapshot-001',
        universeSize: 3,
        durationMs: 42,
        isReused: false,
      },
      {
        asOf: '2026-10-30',
        snapshotId: 'snapshot-001',
        universeSize: 3,
        durationMs: 42,
        isReused: true,
      },
    ]);
  });
});
