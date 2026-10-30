import { describe, expect, it } from 'vitest';

import { err, ok } from '@mf/shared-kernel';

import { InMemoryImportLogger } from '../../../../../../test/fakes/in-memory-import-logger.js';
import { UpdateConflictError } from '../../../domain/errors/update-conflict.error.js';
import { LaunchImportRunUseCase } from './launch-import-run.use-case.js';

const COMMAND = { kind: 'update', groups: ['cdi'] } as const;
const STARTED = { runId: 'r1', sources: [] };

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
    });

    const result = await launch.execute(COMMAND);

    expect(result).toEqual({ ok: false, error: conflict });
    expect(hasProcessed).toBe(false);
  });
});
