import { describe, expect, it, vi } from 'vitest';

import { err, ok } from '@mf/shared-kernel';

import { localDate } from '../../../../../../test/builders/dates.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryImportLogger } from '../../../../../../test/fakes/in-memory-import-logger.js';
import { InMemoryImportRunRepository } from '../../../../../../test/fakes/in-memory-import-run.repository.js';
import { UpdateConflictError } from '../../../domain/errors/update-conflict.error.js';
import { ImportRun } from '../../../domain/model/import-run.aggregate.js';
import { LaunchImportRunUseCase } from './launch-import-run.use-case.js';

const COMMAND = { kind: 'update', groups: ['cdi'] } as const;
const STARTED = { runId: 'r1', sources: [] };
const NOW = new Date('2026-10-30T10:00:00.000Z');
const clock = new FixedClock(localDate('2026-10-30'), NOW);
const recovery = () => ({ runs: new InMemoryImportRunRepository(), clock });

/** Grava a execução inicial e depois falha, como um banco que caiu no meio do processamento. */
class FailingAfterStartRepository extends InMemoryImportRunRepository {
  override save(): Promise<void> {
    return Promise.reject(new Error('disco cheio'));
  }
}

describe('DL-01 LaunchImportRunUseCase', () => {
  it('returns the run id before the processing ends', async () => {
    let finishProcessing: () => void = () => undefined;
    const launch = new LaunchImportRunUseCase({
      start: { execute: () => Promise.resolve(ok(STARTED)) },
      process: {
        execute: () =>
          new Promise<void>((resolve) => {
            finishProcessing = resolve;
          }),
      },
      logger: new InMemoryImportLogger(),
      ...recovery(),
    });

    const result = await launch.execute(COMMAND);
    finishProcessing();

    expect(result).toEqual({ ok: true, value: { runId: 'r1' } });
  });

  it('logs the reason when the background processing crashes', async () => {
    const logger = new InMemoryImportLogger();
    const launch = new LaunchImportRunUseCase({
      start: { execute: () => Promise.resolve(ok(STARTED)) },
      process: { execute: () => Promise.reject(new Error('banco fora do ar')) },
      logger,
      ...recovery(),
    });

    await launch.execute(COMMAND);
    await Promise.resolve();
    await Promise.resolve();

    expect(logger.entries).toEqual([
      { event: 'run-crashed', runId: 'r1', reason: 'banco fora do ar' },
    ]);
  });
});

describe('DL-02 LaunchImportRunUseCase', () => {
  it('returns the conflict and processes nothing', async () => {
    const conflict = new UpdateConflictError('r0');
    let hasProcessed = false;
    const launch = new LaunchImportRunUseCase({
      start: { execute: () => Promise.resolve(err(conflict)) },
      process: {
        execute: () => {
          hasProcessed = true;
          return Promise.resolve();
        },
      },
      logger: new InMemoryImportLogger(),
      ...recovery(),
    });

    const result = await launch.execute(COMMAND);

    expect(result).toEqual({ ok: false, error: conflict });
    expect(hasProcessed).toBe(false);
  });
});

describe('DL-12 LaunchImportRunUseCase', () => {
  const aRunningRun = () =>
    ImportRun.start({ id: 'r1', startedAt: NOW, sources: [{ id: 's1', source: 'CDI' }] });

  it('marks the run as failed when the processing crashes, so a new update is accepted', async () => {
    const runs = new InMemoryImportRunRepository();
    await runs.save(aRunningRun());
    const launch = new LaunchImportRunUseCase({
      start: { execute: () => Promise.resolve(ok(STARTED)) },
      process: { execute: () => Promise.reject(new Error('banco fora do ar')) },
      logger: new InMemoryImportLogger(),
      runs,
      clock,
    });

    await launch.execute(COMMAND);

    await vi.waitFor(async () => {
      expect(await runs.findRunning()).toEqual([]);
    });
    const run = await runs.findById('r1');
    expect(run?.status).toBe('FAILED');
    expect(run?.finishedAt).toEqual(NOW);
    expect(run?.sources[0]?.result).toBe('FAILED');
    expect(run?.sources[0]?.message).toContain('erro inesperado');
  });

  it('logs when marking the run as failed also fails, without an unhandled rejection', async () => {
    const runs = new FailingAfterStartRepository();
    runs.runs.set('r1', aRunningRun());
    const logger = new InMemoryImportLogger();
    const launch = new LaunchImportRunUseCase({
      start: { execute: () => Promise.resolve(ok(STARTED)) },
      process: { execute: () => Promise.reject(new Error('banco fora do ar')) },
      logger,
      runs,
      clock,
    });

    await launch.execute(COMMAND);

    await vi.waitFor(() => {
      expect(logger.entries).toHaveLength(2);
    });
    expect(logger.entries[1]).toMatchObject({
      event: 'run-crashed',
      runId: 'r1',
      reason: expect.stringContaining('disco cheio') as string,
    });
  });
});
