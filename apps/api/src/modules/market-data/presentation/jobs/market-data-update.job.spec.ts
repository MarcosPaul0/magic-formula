import { SchedulerRegistry } from '@nestjs/schedule';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import { FixedClock } from '../../../../../test/fakes/fixed-clock.js';
import { InMemoryImportLogger } from '../../../../../test/fakes/in-memory-import-logger.js';
import { InMemoryImportRunRepository } from '../../../../../test/fakes/in-memory-import-run.repository.js';
import { InMemoryUploadPreviewRepository } from '../../../../../test/fakes/in-memory-upload-preview.repository.js';
import { InlineUnitOfWork } from '../../../../../test/fakes/inline-unit-of-work.js';
import { SequentialIdGenerator } from '../../../../../test/fakes/sequential-id-generator.js';
import { parseEnv, type RawEnv } from '../../../../config/env.schema.js';
import { LaunchImportRunUseCase } from '../../application/use-cases/launch-import-run/launch-import-run.use-case.js';
import {
  RunScheduledUpdateUseCase,
  type ScheduledUpdate,
} from '../../application/use-cases/run-scheduled-update/run-scheduled-update.use-case.js';
import type { PlannedImportSource } from '../../application/use-cases/start-import-run/import-run-task.js';
import { StartImportRunUseCase } from '../../application/use-cases/start-import-run/start-import-run.use-case.js';
import { cronJobNameOf, MarketDataUpdateJob } from './market-data-update.job.js';

const CVM_SOURCES = [
  'cad_cia_aberta.csv',
  'fca_cia_aberta_2026.zip',
  'itr_cia_aberta_2026.zip',
  'dfp_cia_aberta_2026.zip',
  'itr_cia_aberta_2025.zip',
  'dfp_cia_aberta_2025.zip',
  'itr_cia_aberta_2024.zip',
  'dfp_cia_aberta_2024.zip',
];

describe('MarketDataUpdateJob', () => {
  let registry: SchedulerRegistry;
  let logger: InMemoryImportLogger;
  /** Fontes de cada execução aberta, na ordem em que os jobs as abriram. */
  let startedRuns: (readonly string[])[];
  let runs: InMemoryImportRunRepository;

  /** Sobe o job de verdade: env → `parseEnv` → crons no `SchedulerRegistry`. */
  const startJob = (today: string, rawEnv: RawEnv = {}): void => {
    const clock = new FixedClock(localDate(today));
    const launch = new LaunchImportRunUseCase({
      start: new StartImportRunUseCase({
        runs,
        previews: new InMemoryUploadPreviewRepository(),
        ids: new SequentialIdGenerator(),
        unitOfWork: new InlineUnitOfWork(),
        clock,
      }),
      process: {
        execute: ({ sources }: { readonly sources: readonly PlannedImportSource[] }) => {
          startedRuns.push(sources.map(({ label }) => label));
          return Promise.resolve();
        },
      },
      logger,
      runs,
      clock,
    });
    const job = new MarketDataUpdateJob(
      registry,
      new RunScheduledUpdateUseCase({ launch, clock, logger }),
      parseEnv(rawEnv),
    );
    job.onApplicationBootstrap();
  };

  const finishOpenRuns = async (): Promise<void> => {
    for (const run of await runs.findRunning()) {
      for (const { id } of run.sources) {
        run.beginSource(id);
        run.completeSource(id, 'SUCCEEDED');
      }
      run.finish(new Date('2026-10-28T12:00:00.000Z'));
      await runs.save(run);
    }
  };

  const cronOf = (update: ScheduledUpdate) => registry.getCronJob(cronJobNameOf(update));

  /** Dispara o cron como o relógio faria e espera o caso de uso assíncrono terminar. */
  const fire = async (update: ScheduledUpdate): Promise<void> => {
    await cronOf(update).fireOnTick();
    await vi.advanceTimersByTimeAsync(0);
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  };

  const nextFireAt = (update: ScheduledUpdate): string | null => cronOf(update).nextDate().toISO();

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    registry = new SchedulerRegistry();
    logger = new InMemoryImportLogger();
    startedRuns = [];
    runs = new InMemoryImportRunRepository();
  });

  afterEach(() => {
    for (const job of registry.getCronJobs().values()) void job.stop();
    vi.useRealTimers();
  });

  describe('SCH-01 default schedule', () => {
    it('runs quotes at 21:30 on weekdays in America/Sao_Paulo', () => {
      vi.setSystemTime(new Date('2026-10-28T12:00:00.000Z'));
      startJob('2026-10-28');

      expect(nextFireAt('quotes')).toBe('2026-10-28T21:30:00.000-03:00');
      expect(cronOf('quotes').cronTime.source).toBe('30 21 * * 1-5');
    });

    it('skips the weekend for quotes', () => {
      vi.setSystemTime(new Date('2026-10-31T01:00:00.000Z'));
      startJob('2026-10-30');

      expect(nextFireAt('quotes')).toBe('2026-11-02T21:30:00.000-03:00');
    });

    it('runs CDI at 21:45 daily, on a Sunday too', () => {
      vi.setSystemTime(new Date('2026-11-01T12:00:00.000Z'));
      startJob('2026-11-01');

      expect(nextFireAt('cdi')).toBe('2026-11-01T21:45:00.000-03:00');
    });

    it('runs CVM files at 06:00 on Saturdays', () => {
      vi.setSystemTime(new Date('2026-10-28T12:00:00.000Z'));
      startJob('2026-10-28');

      expect(nextFireAt('cvm')).toBe('2026-10-31T06:00:00.000-03:00');
    });

    it('asks for only the sources of each job', async () => {
      startJob('2026-10-28');

      await fire('quotes');
      await finishOpenRuns();
      await fire('cdi');
      await finishOpenRuns();
      await fire('cvm');

      expect(startedRuns).toEqual([['COTAHIST'], ['CDI'], CVM_SOURCES]);
    });
  });

  describe('SCH-02 daily reinforcement after a CVM deadline', () => {
    it('fires at 06:00 every day', () => {
      vi.setSystemTime(new Date('2026-10-28T12:00:00.000Z'));
      startJob('2026-10-28');

      expect(nextFireAt('cvm-window')).toBe('2026-10-29T06:00:00.000-03:00');
    });

    it('runs the CVM files on the 15th day after the deadline', async () => {
      startJob('2026-08-29');

      await fire('cvm-window');

      expect(startedRuns).toEqual([CVM_SOURCES]);
    });

    it('does nothing outside the window', async () => {
      startJob('2026-08-30');

      await fire('cvm-window');

      expect(startedRuns).toEqual([]);
      expect(logger.entries).toEqual([]);
    });

    it('runs once when the Saturday cron and the window cron fire on the same day', async () => {
      startJob('2026-08-22');

      await fire('cvm');
      await finishOpenRuns();
      await fire('cvm-window');

      expect(startedRuns).toEqual([CVM_SOURCES]);
    });

    it('runs once when both fire at the same instant', async () => {
      startJob('2026-08-22');

      await Promise.all([fire('cvm'), fire('cvm-window')]);

      expect(startedRuns).toEqual([CVM_SOURCES]);
    });
  });

  describe('SCH-03 schedule disabled', () => {
    it('registers no job when MARKET_DATA_SCHEDULE_ENABLED=false', () => {
      startJob('2026-10-28', { MARKET_DATA_SCHEDULE_ENABLED: 'false' });

      expect(registry.getCronJobs().size).toBe(0);
    });

    it('registers the 4 jobs by default and with the string true', () => {
      startJob('2026-10-28');
      const byDefault = registry.getCronJobs().size;
      for (const job of registry.getCronJobs().values()) void job.stop();
      registry = new SchedulerRegistry();

      startJob('2026-10-28', { MARKET_DATA_SCHEDULE_ENABLED: 'true' });

      expect(byDefault).toBe(4);
      expect(registry.getCronJobs().size).toBe(4);
    });
  });

  describe('SCH-04 cron from the environment', () => {
    it.each([
      ['quotes', 'MARKET_DATA_QUOTES_CRON'],
      ['cdi', 'MARKET_DATA_CDI_CRON'],
      ['cvm', 'MARKET_DATA_CVM_CRON'],
      ['cvm-window', 'MARKET_DATA_CVM_WINDOW_CRON'],
    ] as const)('uses the expression of the variable for %s', (update, variable) => {
      vi.setSystemTime(new Date('2026-10-28T12:00:00.000Z'));
      startJob('2026-10-28', { [variable]: '15 10 * * *' });

      expect(cronOf(update).cronTime.source).toBe('15 10 * * *');
      expect(nextFireAt(update)).toBe('2026-10-28T10:15:00.000-03:00');
    });
  });

  describe('SCH-05 invalid cron', () => {
    it.each([
      'MARKET_DATA_QUOTES_CRON',
      'MARKET_DATA_CDI_CRON',
      'MARKET_DATA_CVM_CRON',
      'MARKET_DATA_CVM_WINDOW_CRON',
    ])('refuses to boot naming %s', (variable) => {
      const parse = () => parseEnv({ [variable]: 'toda sexta' });

      expect(parse).toThrow(new RegExp(variable));
    });

    it('refuses to boot naming the variable when the flag is not true or false', () => {
      const parse = () => parseEnv({ MARKET_DATA_SCHEDULE_ENABLED: 'sim' });

      expect(parse).toThrow(/MARKET_DATA_SCHEDULE_ENABLED/);
    });
  });

  describe('SCH-06 job fires during a run', () => {
    it('skips the run and logs the skip', async () => {
      startJob('2026-10-28');
      await fire('cdi');

      await fire('quotes');

      expect(startedRuns).toEqual([['CDI']]);
      expect(logger.entries).toContainEqual({
        event: 'scheduled-skipped',
        update: 'quotes',
        reason: expect.stringContaining('em andamento') as string,
      });
    });

    it('tries the CVM files again on the next fire of the same day', async () => {
      startJob('2026-08-22');
      await fire('cdi');
      await fire('cvm');
      await finishOpenRuns();

      await fire('cvm-window');

      expect(startedRuns).toEqual([['CDI'], CVM_SOURCES]);
    });
  });
});
