import { beforeEach, describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import { FakeFileTypeDetector } from '../../../../../../test/fakes/fake-file-type.detector.js';
import { FakeImportPipelines } from '../../../../../../test/fakes/fake-import-pipelines.js';
import { FakeUploadFileStore } from '../../../../../../test/fakes/fake-upload-file.store.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryImportRunRepository } from '../../../../../../test/fakes/in-memory-import-run.repository.js';
import { InMemoryUploadPreviewRepository } from '../../../../../../test/fakes/in-memory-upload-preview.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { SequentialIdGenerator } from '../../../../../../test/fakes/sequential-id-generator.js';
import { DiscardUploadUseCase } from '../discard-upload/discard-upload.use-case.js';
import { PurgeExpiredPreviewsUseCase } from '../purge-expired-previews/purge-expired-previews.use-case.js';
import { StartImportRunUseCase } from '../start-import-run/start-import-run.use-case.js';
import { PreviewUploadUseCase } from './preview-upload.use-case.js';

const CREATED_AT = new Date('2026-10-29T10:00:00.000Z');
const clockAt = (instant: string) => new FixedClock(localDate('2026-10-30'), new Date(instant));
const COMMAND = { filePath: '/tmp/multer-1', originalName: 'COTAHIST_D27102026.ZIP' };
const STORED_PATH = '/previews/preview-001/COTAHIST_D27102026.ZIP';

describe('Upload previews', () => {
  let previews: InMemoryUploadPreviewRepository;
  let uploadFiles: FakeUploadFileStore;
  let detector: FakeFileTypeDetector;
  let pipelines: FakeImportPipelines;
  let useCase: PreviewUploadUseCase;

  beforeEach(() => {
    previews = new InMemoryUploadPreviewRepository();
    uploadFiles = new FakeUploadFileStore();
    detector = new FakeFileTypeDetector('B3_QUOTES');
    pipelines = new FakeImportPipelines();
    useCase = new PreviewUploadUseCase({
      previews,
      uploadFiles,
      detector,
      pipelines: pipelines.asPipelines(),
      ids: new SequentialIdGenerator('preview'),
      clock: new FixedClock(localDate('2026-10-29'), CREATED_AT),
    });
  });

  describe('UPL-03 preview', () => {
    it('answers type, period, counts and warnings, writing no business data', async () => {
      pipelines.summary = {
        coveredPeriod: { start: localDate('2026-10-27'), end: localDate('2026-10-28') },
        companyCount: undefined,
        tickerCount: 4,
      };
      pipelines.warningCount = 2;

      const result = await useCase.execute(COMMAND);

      expect(result).toEqual({
        ok: true,
        value: {
          previewId: 'preview-001',
          fileName: 'COTAHIST_D27102026.ZIP',
          detectedType: 'B3_QUOTES',
          coveredPeriod: { start: '2026-10-27', end: '2026-10-28' },
          companyCount: undefined,
          tickerCount: 4,
          recordCount: 1,
          warningCount: 2,
        },
      });
      expect(pipelines.written).toEqual([]);
    });

    it('stores the preview with the original name and the instant of the clock', async () => {
      await useCase.execute(COMMAND);

      const stored = previews.previews.get('preview-001');
      expect(stored?.fileName).toBe('COTAHIST_D27102026.ZIP');
      expect(stored?.storedPath).toBe(STORED_PATH);
      expect(stored?.detectedType).toBe('B3_QUOTES');
      expect(stored?.createdAt).toEqual(CREATED_AT);
    });
  });

  describe('UPL-07 refused file', () => {
    it('deletes the file and stores no preview when the type is not recognized', async () => {
      detector.rejected.add(COMMAND.originalName);

      const result = await useCase.execute(COMMAND);

      expect(result).toMatchObject({
        ok: false,
        error: { code: 'MARKET_DATA_UNKNOWN_FILE_LAYOUT' },
      });
      expect(uploadFiles.files.size).toBe(0);
      expect(previews.previews.size).toBe(0);
    });

    it('deletes the file and stores no preview when the layout is invalid', async () => {
      pipelines.failing.add(STORED_PATH);

      const result = await useCase.execute(COMMAND);

      expect(result).toMatchObject({ ok: false, error: { code: 'SCRIPTED_PARSE_ERROR' } });
      expect(uploadFiles.files.size).toBe(0);
      expect(previews.previews.size).toBe(0);
    });

    it('deletes the file when reading it throws, and lets the exception reach the filter', async () => {
      pipelines.throwing.add(STORED_PATH);

      await expect(useCase.execute(COMMAND)).rejects.toThrow('falha inesperada');

      expect(uploadFiles.files.size).toBe(0);
      expect(previews.previews.size).toBe(0);
    });
  });

  describe('UPL-14 file name', () => {
    it('responds with an error and stores nothing for a name over 255 characters', async () => {
      const result = await useCase.execute({ ...COMMAND, originalName: `${'a'.repeat(300)}.csv` });

      expect(result).toMatchObject({
        ok: false,
        error: { code: 'MARKET_DATA_INVALID_FILE_NAME' },
      });
      expect(uploadFiles.files.size).toBe(0);
      expect(await previews.findById('preview-001')).toBeUndefined();
    });

    it('stores the file under its base name', async () => {
      const result = await useCase.execute({ ...COMMAND, originalName: '../../evil.csv' });

      expect(result).toMatchObject({ ok: true, value: { fileName: 'evil.csv' } });
    });

    it('leaves no preview folder when the save throws', async () => {
      const original = uploadFiles.save.bind(uploadFiles);
      uploadFiles.save = async (previewId, sourcePath, fileName) => {
        await original(previewId, sourcePath, fileName);
        throw new Error('disco cheio');
      };

      await expect(useCase.execute(COMMAND)).rejects.toThrow('disco cheio');

      expect(uploadFiles.files.size).toBe(0);
    });
  });

  describe('UPL-05 discard', () => {
    it('deletes the stored file and the preview', async () => {
      await useCase.execute(COMMAND);
      const discard = new DiscardUploadUseCase(previews, uploadFiles);

      const result = await discard.execute('preview-001');

      expect(result.ok).toBe(true);
      expect(uploadFiles.files.size).toBe(0);
      expect(previews.previews.size).toBe(0);
    });

    it('UPL-13 answers not found for an unknown preview', async () => {
      const discard = new DiscardUploadUseCase(previews, uploadFiles);

      const result = await discard.execute('missing');

      expect(result).toMatchObject({ ok: false, error: { code: 'MARKET_DATA_PREVIEW_NOT_FOUND' } });
    });
  });

  describe('UPL-12 expiration after 24 hours', () => {
    const purgeAt = (instant: string) =>
      new PurgeExpiredPreviewsUseCase(previews, uploadFiles, clockAt(instant)).execute();

    const confirmAt = (instant: string) =>
      new StartImportRunUseCase({
        runs: new InMemoryImportRunRepository(),
        previews,
        ids: new SequentialIdGenerator('run'),
        unitOfWork: new InlineUnitOfWork(),
        clock: clockAt(instant),
      }).execute({ kind: 'upload-confirmation', previewIds: ['preview-001'] });

    it('keeps the file and the preview before 24 hours', async () => {
      await useCase.execute(COMMAND);

      const purged = await purgeAt('2026-10-30T09:59:59.999Z');

      expect(purged).toBe(0);
      expect(uploadFiles.files.get('preview-001')).toBe(STORED_PATH);
      expect((await confirmAt('2026-10-30T09:59:59.999Z')).ok).toBe(true);
    });

    it('deletes the stored file and the preview at 24 hours', async () => {
      await useCase.execute(COMMAND);

      const purged = await purgeAt('2026-10-30T10:00:00.000Z');

      expect(purged).toBe(1);
      expect(uploadFiles.files.size).toBe(0);
      expect(previews.previews.size).toBe(0);
    });

    it('no longer confirms the preview at 24 hours, even before the purge runs', async () => {
      await useCase.execute(COMMAND);

      const result = await confirmAt('2026-10-30T10:00:00.000Z');

      expect(result).toMatchObject({ ok: false, error: { code: 'MARKET_DATA_PREVIEW_NOT_FOUND' } });
    });

    it('no longer confirms the preview after the purge', async () => {
      await useCase.execute(COMMAND);
      await purgeAt('2026-10-30T10:00:00.000Z');

      const result = await confirmAt('2026-10-30T10:00:00.000Z');

      expect(result).toMatchObject({ ok: false, error: { code: 'MARKET_DATA_PREVIEW_NOT_FOUND' } });
    });
  });
});
