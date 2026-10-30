import { beforeEach, describe, expect, it } from 'vitest';

import { localDate } from '../../../../../../test/builders/dates.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryImportRunRepository } from '../../../../../../test/fakes/in-memory-import-run.repository.js';
import { InMemoryUploadPreviewRepository } from '../../../../../../test/fakes/in-memory-upload-preview.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { SequentialIdGenerator } from '../../../../../../test/fakes/sequential-id-generator.js';
import { UploadPreview } from '../../../domain/model/upload-preview.entity.js';
import { ALL_UPDATE_SOURCE_GROUPS } from './import-run-task.js';
import { StartImportRunUseCase } from './start-import-run.use-case.js';

const NOW = new Date('2026-10-30T10:00:00.000Z');

describe('StartImportRunUseCase', () => {
  let runs: InMemoryImportRunRepository;
  let previews: InMemoryUploadPreviewRepository;
  let useCase: StartImportRunUseCase;

  beforeEach(() => {
    runs = new InMemoryImportRunRepository();
    previews = new InMemoryUploadPreviewRepository();
    useCase = new StartImportRunUseCase({
      runs,
      previews,
      ids: new SequentialIdGenerator('run'),
      unitOfWork: new InlineUnitOfWork(),
      clock: new FixedClock(localDate('2026-10-30'), NOW),
    });
  });

  it('DL-01 plans the cadastre, the FCA, 6 ITR/DFP files, COTAHIST and CDI, all pending', async () => {
    const result = await useCase.execute({ kind: 'update', groups: ALL_UPDATE_SOURCE_GROUPS });

    if (!result.ok) throw result.error;
    expect(result.value.runId).toBe('run-001');
    const expectedLabels = [
      'cad_cia_aberta.csv',
      'fca_cia_aberta_2026.zip',
      'itr_cia_aberta_2026.zip',
      'dfp_cia_aberta_2026.zip',
      'itr_cia_aberta_2025.zip',
      'dfp_cia_aberta_2025.zip',
      'itr_cia_aberta_2024.zip',
      'dfp_cia_aberta_2024.zip',
      'COTAHIST',
      'CDI',
    ];
    expect(result.value.sources.map((source) => source.label)).toEqual(expectedLabels);
    const run = runs.runs.get('run-001');
    expect(run?.status).toBe('RUNNING');
    expect(run?.startedAt).toEqual(NOW);
    expect(run?.sources.map((source) => [source.source, source.result])).toEqual(
      expectedLabels.map((label) => [label, 'PENDING']),
    );
  });

  it.each([
    ['quotes', ['COTAHIST']],
    ['cdi', ['CDI']],
  ] as const)('runs only the selected group %s', async (group, labels) => {
    const result = await useCase.execute({ kind: 'update', groups: [group] });

    if (!result.ok) throw result.error;
    expect(result.value.sources.map((source) => source.label)).toEqual(labels);
  });

  it('runs the 8 CVM files for the cvm group', async () => {
    const result = await useCase.execute({ kind: 'update', groups: ['cvm'] });

    if (!result.ok) throw result.error;
    expect(result.value.sources).toHaveLength(8);
  });

  it('DL-02 rejects a new run while another is in progress', async () => {
    await useCase.execute({ kind: 'update', groups: ['cdi'] });

    const result = await useCase.execute({ kind: 'update', groups: ['quotes'] });

    expect(result).toMatchObject({ ok: false, error: { code: 'MARKET_DATA_UPDATE_CONFLICT' } });
    expect(runs.runs.size).toBe(1);
  });

  describe('upload confirmation', () => {
    const aPreview = (id: string, createdAt = NOW) =>
      UploadPreview.of({
        id,
        fileName: `${id}.csv`,
        storedPath: `/previews/${id}.csv`,
        detectedType: 'CVM_COMPANIES',
        createdAt,
      });

    it('uses the same run mechanism, one source per preview', async () => {
      await previews.save(aPreview('a'));
      await previews.save(aPreview('b'));

      const result = await useCase.execute({
        kind: 'upload-confirmation',
        previewIds: ['a', 'b'],
      });

      if (!result.ok) throw result.error;
      expect(result.value.sources.map((source) => [source.label, source.task])).toEqual([
        ['a.csv', { kind: 'upload', previewId: 'a' }],
        ['b.csv', { kind: 'upload', previewId: 'b' }],
      ]);
    });

    it('UPL-13 rejects an unknown preview and starts nothing', async () => {
      const result = await useCase.execute({
        kind: 'upload-confirmation',
        previewIds: ['missing'],
      });

      expect(result).toMatchObject({ ok: false, error: { code: 'MARKET_DATA_PREVIEW_NOT_FOUND' } });
      expect(runs.runs.size).toBe(0);
    });

    it('UPL-12 no longer confirms a preview after 24 hours', async () => {
      await previews.save(aPreview('old', new Date('2026-10-29T10:00:00.000Z')));

      const result = await useCase.execute({ kind: 'upload-confirmation', previewIds: ['old'] });

      expect(result).toMatchObject({ ok: false, error: { code: 'MARKET_DATA_PREVIEW_NOT_FOUND' } });
    });
  });
});
