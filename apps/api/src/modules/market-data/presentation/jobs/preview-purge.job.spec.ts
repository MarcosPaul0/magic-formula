import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import { anExpiredUploadPreview } from '../../../../../test/builders/upload-preview.builder.js';
import { FakeUploadFileStore } from '../../../../../test/fakes/fake-upload-file.store.js';
import { FixedClock } from '../../../../../test/fakes/fixed-clock.js';
import { InMemoryUploadPreviewRepository } from '../../../../../test/fakes/in-memory-upload-preview.repository.js';
import { PurgeExpiredPreviewsUseCase } from '../../application/use-cases/purge-expired-previews/purge-expired-previews.use-case.js';
import { PreviewPurgeJob } from './preview-purge.job.js';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

describe('UPL-12 PreviewPurgeJob', () => {
  let previews: InMemoryUploadPreviewRepository;
  let job: PreviewPurgeJob;

  beforeEach(() => {
    vi.useFakeTimers();
    previews = new InMemoryUploadPreviewRepository();
    job = new PreviewPurgeJob(
      new PurgeExpiredPreviewsUseCase(
        previews,
        new FakeUploadFileStore(),
        new FixedClock(localDate('2026-10-28')),
      ),
    );
  });

  afterEach(() => {
    job.onModuleDestroy();
    vi.useRealTimers();
  });

  it('deletes the expired previews at boot', async () => {
    await previews.save(anExpiredUploadPreview('antiga'));

    await job.onApplicationBootstrap();

    expect(await previews.findAll()).toEqual([]);
  });

  it('deletes again once a day after boot', async () => {
    await job.onApplicationBootstrap();
    await previews.save(anExpiredUploadPreview('do-dia'));

    await vi.advanceTimersByTimeAsync(ONE_DAY_MS);

    expect(await previews.findAll()).toEqual([]);
  });
});
