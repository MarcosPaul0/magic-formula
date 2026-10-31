import { beforeEach, describe, expect, it } from 'vitest';

import { DomainError, err, ok, type Result } from '@mf/shared-kernel';

import { localDate } from '../../../../../../test/builders/dates.js';
import { aCdiPoint, aQuote } from '../../../../../../test/builders/market-records.builder.js';
import { ContentFileHasher } from '../../../../../../test/fakes/content-file-hasher.js';
import { FakeImportPipelines } from '../../../../../../test/fakes/fake-import-pipelines.js';
import { FakeRawFileStore } from '../../../../../../test/fakes/fake-raw-file.store.js';
import { FakeSourceFileProvider } from '../../../../../../test/fakes/fake-source-file.provider.js';
import { FakeUploadFileStore } from '../../../../../../test/fakes/fake-upload-file.store.js';
import { FixedClock } from '../../../../../../test/fakes/fixed-clock.js';
import { InMemoryDataImportRepository } from '../../../../../../test/fakes/in-memory-data-import.repository.js';
import { InMemoryImportLogger } from '../../../../../../test/fakes/in-memory-import-logger.js';
import { InMemoryImportRunRepository } from '../../../../../../test/fakes/in-memory-import-run.repository.js';
import { InMemoryMarketRecordsRepository } from '../../../../../../test/fakes/in-memory-market-records.repository.js';
import { InMemoryUploadPreviewRepository } from '../../../../../../test/fakes/in-memory-upload-preview.repository.js';
import { InlineUnitOfWork } from '../../../../../../test/fakes/inline-unit-of-work.js';
import { SequentialIdGenerator } from '../../../../../../test/fakes/sequential-id-generator.js';
import { UploadPreview } from '../../../domain/model/upload-preview.entity.js';
import type { ImportSource } from '../../../domain/value-objects/import-source.vo.js';
import type {
  SourceFetch,
  SourceFile,
  SourceRequest,
} from '../../ports/source-file-provider.port.js';
import { ImportFileUseCase } from '../import-file/import-file.use-case.js';
import {
  ALL_UPDATE_SOURCE_GROUPS,
  type UpdateSourceGroup,
} from '../start-import-run/import-run-task.js';
import { StartImportRunUseCase } from '../start-import-run/start-import-run.use-case.js';
import { ProcessImportRunUseCase, UPLOAD_STEPS_LINK } from './process-import-run.use-case.js';

const NOW = new Date('2026-10-30T10:00:00.000Z');

class SourceOutageError extends DomainError {
  constructor() {
    super('DOWNLOAD_FAILED', 'Não foi possível baixar o arquivo: a fonte respondeu HTTP 503.');
  }
}

function aSourceFile(fileName: string, importSource: ImportSource = 'CVM_COMPANIES'): SourceFile {
  return { importSource, fileName, filePath: `/downloads/${fileName}`, receipt: undefined };
}

const filesOf = (...files: readonly SourceFile[]): Result<SourceFetch> =>
  ok({ kind: 'files', files });

describe('ProcessImportRunUseCase', () => {
  const clock = new FixedClock(localDate('2026-10-30'), NOW);
  let runs: InMemoryImportRunRepository;
  let previews: InMemoryUploadPreviewRepository;
  let records: InMemoryMarketRecordsRepository;
  let imports: InMemoryDataImportRepository;
  let pipelines: FakeImportPipelines;
  let rawFiles: FakeRawFileStore;
  let uploadFiles: FakeUploadFileStore;

  const run = async (
    provider: FakeSourceFileProvider,
    command:
      | { readonly kind: 'update'; readonly groups: readonly UpdateSourceGroup[] }
      | { readonly kind: 'upload-confirmation'; readonly previewIds: readonly string[] },
  ) => {
    const started = await new StartImportRunUseCase({
      runs,
      previews,
      ids: new SequentialIdGenerator('run'),
      unitOfWork: new InlineUnitOfWork(),
      clock,
    }).execute(command);
    if (!started.ok) throw started.error;
    const importFile = new ImportFileUseCase({
      pipelines: pipelines.asPipelines(),
      imports,
      hasher: new ContentFileHasher(),
      ids: new SequentialIdGenerator('import'),
      unitOfWork: new InlineUnitOfWork(),
      clock,
      logger: new InMemoryImportLogger(),
    });
    await new ProcessImportRunUseCase({
      runs,
      importFile,
      provider,
      rawFiles,
      records,
      previews,
      uploadFiles,
      clock,
    }).execute(started.value);
    const finished = runs.runs.get(started.value.runId);
    if (!finished) throw new Error('execução não gravada');
    return finished;
  };

  const sourceNamed = (
    finished: Awaited<ReturnType<typeof run>>,
    label: string,
  ): { result: string; message: string | undefined } => {
    const source = finished.sources.find((candidate) => candidate.source === label);
    if (!source) throw new Error(`sem fonte ${label}`);
    return { result: source.result, message: source.message };
  };

  beforeEach(() => {
    runs = new InMemoryImportRunRepository();
    previews = new InMemoryUploadPreviewRepository();
    records = new InMemoryMarketRecordsRepository();
    imports = new InMemoryDataImportRepository();
    pipelines = new FakeImportPipelines();
    rawFiles = new FakeRawFileStore();
    uploadFiles = new FakeUploadFileStore();
  });

  describe('DL-09 failure of one source', () => {
    const everythingOkExcept = (failing: SourceRequest['kind']) => {
      let fileNumber = 0;
      return (request: SourceRequest) => {
        if (request.kind === failing) return err(new SourceOutageError());
        fileNumber += 1;
        return filesOf(aSourceFile(`${request.kind}-${String(fileNumber)}.csv`));
      };
    };

    it('continues with the others and reports it with a pt-BR message and its upload link', async () => {
      const provider = new FakeSourceFileProvider(everythingOkExcept('companies'));

      const finished = await run(provider, { kind: 'update', groups: ALL_UPDATE_SOURCE_GROUPS });

      const failed = sourceNamed(finished, 'cad_cia_aberta.csv');
      expect(failed.result).toBe('FAILED');
      expect(failed.message).toContain('a fonte respondeu HTTP 503');
      expect(failed.message).toContain('Envie cad_cia_aberta.csv manualmente');
      expect(failed.message).toContain(UPLOAD_STEPS_LINK);
      expect(sourceNamed(finished, 'COTAHIST').result).toBe('SUCCEEDED');
      expect(sourceNamed(finished, 'CDI').result).toBe('SUCCEEDED');
      expect(provider.requests).toHaveLength(10);
      expect(finished.status).toBe('FAILED');
      expect(finished.finishedAt).toEqual(NOW);
    });

    it('fails only that source when its file does not import', async () => {
      const provider = new FakeSourceFileProvider((request) =>
        filesOf(aSourceFile(`${request.kind}.csv`)),
      );
      pipelines.failing.add('/raw/quotes.csv');

      const finished = await run(provider, { kind: 'update', groups: ['quotes', 'cdi'] });

      expect(sourceNamed(finished, 'COTAHIST').result).toBe('FAILED');
      expect(sourceNamed(finished, 'COTAHIST').message).toContain('Layout do arquivo');
      expect(sourceNamed(finished, 'COTAHIST').message).toContain(UPLOAD_STEPS_LINK);
      expect(sourceNamed(finished, 'CDI').result).toBe('SUCCEEDED');
    });

    it('holds an unexpected exception at the source, so the run always finishes', async () => {
      const provider = new FakeSourceFileProvider((request) => {
        if (request.kind === 'quotes') throw new Error('erro inesperado');
        return filesOf(aSourceFile('cdi.json', 'BCB_CDI'));
      });

      const finished = await run(provider, { kind: 'update', groups: ['quotes', 'cdi'] });

      expect(sourceNamed(finished, 'COTAHIST')).toMatchObject({ result: 'FAILED' });
      expect(sourceNamed(finished, 'COTAHIST').message).toContain('erro inesperado');
      expect(sourceNamed(finished, 'CDI').result).toBe('SUCCEEDED');
      expect(finished.status).toBe('FAILED');
    });

    it('does not tell the user to upload the CDI, which has no upload, but keeps the link', async () => {
      const provider = new FakeSourceFileProvider(() => err(new SourceOutageError()));

      const finished = await run(provider, { kind: 'update', groups: ['cdi'] });

      const { message } = sourceNamed(finished, 'CDI');
      expect(message).toContain('Tente de novo mais tarde');
      expect(message).toContain(UPLOAD_STEPS_LINK);
    });

    it('stops at the first failed day and keeps the days already imported', async () => {
      records.quotes = [aQuote('2026-10-23')];
      const provider = new FakeSourceFileProvider(() =>
        filesOf(
          aSourceFile('COTAHIST_D26102026.ZIP', 'B3_QUOTES'),
          aSourceFile('COTAHIST_D27102026.ZIP', 'B3_QUOTES'),
          aSourceFile('COTAHIST_D28102026.ZIP', 'B3_QUOTES'),
        ),
      );
      pipelines.failing.add('/raw/COTAHIST_D27102026.ZIP');

      const finished = await run(provider, { kind: 'update', groups: ['quotes'] });

      expect(pipelines.written).toEqual(['/raw/COTAHIST_D26102026.ZIP']);
      expect(sourceNamed(finished, 'COTAHIST').result).toBe('FAILED');
      expect(provider.confirmed.map((file) => file.fileName)).toEqual(['COTAHIST_D26102026.ZIP']);
    });
  });

  describe('DL-14 failed daily COTAHIST import', () => {
    const threeDays = () =>
      new FakeSourceFileProvider(() =>
        filesOf(
          aSourceFile('COTAHIST_D26102026.ZIP', 'B3_QUOTES'),
          aSourceFile('COTAHIST_D27102026.ZIP', 'B3_QUOTES'),
          aSourceFile('COTAHIST_D28102026.ZIP', 'B3_QUOTES'),
        ),
      );

    it('discards the files of the failed day and of the later days, and no earlier one', async () => {
      records.quotes = [aQuote('2026-10-23')];
      const provider = threeDays();
      pipelines.failing.add('/raw/COTAHIST_D27102026.ZIP');

      await run(provider, { kind: 'update', groups: ['quotes'] });

      expect(provider.discarded.map((file) => file.fileName)).toEqual([
        'COTAHIST_D27102026.ZIP',
        'COTAHIST_D28102026.ZIP',
      ]);
    });

    it('discards them also when the import throws', async () => {
      records.quotes = [aQuote('2026-10-23')];
      const provider = threeDays();
      pipelines.throwing.add('/raw/COTAHIST_D26102026.ZIP');

      await run(provider, { kind: 'update', groups: ['quotes'] });

      expect(provider.discarded).toHaveLength(3);
    });

    it('discards nothing when every day imports', async () => {
      records.quotes = [aQuote('2026-10-23')];
      const provider = threeDays();

      await run(provider, { kind: 'update', groups: ['quotes'] });

      expect(provider.discarded).toEqual([]);
    });
  });

  describe('DL-12 failed save of the run', () => {
    it('holds a failed save at the start of a source there, and the other sources run', async () => {
      const original = runs.save.bind(runs);
      let saves = 0;
      runs.save = (saved) => {
        saves += 1;
        return saves === 2 ? Promise.reject(new Error('banco ocupado')) : original(saved);
      };

      const finished = await run(new FakeSourceFileProvider(), {
        kind: 'update',
        groups: ['quotes', 'cdi'],
      });

      expect(sourceNamed(finished, 'COTAHIST').result).toBe('FAILED');
      expect(sourceNamed(finished, 'COTAHIST').message).toContain('banco ocupado');
      expect(sourceNamed(finished, 'CDI').result).toBe('NOT_MODIFIED');
      expect(finished.status).toBe('FAILED');
    });
  });

  describe('source results', () => {
    it('finishes the run as SUCCEEDED when no source failed', async () => {
      const provider = new FakeSourceFileProvider(() => ok({ kind: 'not-modified' }));

      const finished = await run(provider, { kind: 'update', groups: ['cdi'] });

      expect(finished.status).toBe('SUCCEEDED');
    });

    it('DL-04 records NOT_MODIFIED without importing anything', async () => {
      const provider = new FakeSourceFileProvider(() => ok({ kind: 'not-modified' }));

      const finished = await run(provider, { kind: 'update', groups: ['quotes'] });

      expect(sourceNamed(finished, 'COTAHIST').result).toBe('NOT_MODIFIED');
      expect(imports.imports.size).toBe(0);
      expect(rawFiles.saved).toEqual([]);
    });

    it('COT-09 records a period with no new session as not modified, not as a failure', async () => {
      const provider = new FakeSourceFileProvider(() => ok({ kind: 'no-new-data' }));

      const finished = await run(provider, { kind: 'update', groups: ['quotes'] });

      expect(sourceNamed(finished, 'COTAHIST')).toEqual({
        result: 'NOT_MODIFIED',
        message: 'Nenhum dado novo nas fontes oficiais.',
      });
      expect(finished.status).toBe('SUCCEEDED');
    });

    it('records SKIPPED and confirms the file when its hash was already imported', async () => {
      const file = aSourceFile('cad_cia_aberta.csv');
      const provider = new FakeSourceFileProvider(() => filesOf(file));
      await run(provider, { kind: 'update', groups: ['cdi'] });

      const finished = await run(provider, { kind: 'update', groups: ['cdi'] });

      expect(sourceNamed(finished, 'CDI').result).toBe('SKIPPED');
      expect(provider.confirmed).toEqual([file, file]);
    });

    it('confirms the validators only after a successful import', async () => {
      const provider = new FakeSourceFileProvider(() => filesOf(aSourceFile('cad.csv')));
      pipelines.failing.add('/raw/cad.csv');

      await run(provider, { kind: 'update', groups: ['cdi'] });

      expect(provider.confirmed).toEqual([]);
    });

    it('stores the file under its official name before importing it', async () => {
      const provider = new FakeSourceFileProvider(() => filesOf(aSourceFile('cad.csv')));

      await run(provider, { kind: 'update', groups: ['cdi'] });

      expect(rawFiles.saved).toEqual([{ sourcePath: '/downloads/cad.csv', fileName: 'cad.csv' }]);
      expect(pipelines.written).toEqual(['/raw/cad.csv']);
    });
  });

  describe('a file that does not exist at the source', () => {
    const notPublished = () => new FakeSourceFileProvider(() => ok({ kind: 'not-published' }));

    it('skips the statements of the current year, not published yet', async () => {
      const finished = await run(notPublished(), { kind: 'update', groups: ['cvm'] });

      expect(sourceNamed(finished, 'dfp_cia_aberta_2026.zip').result).toBe('SKIPPED');
      expect(sourceNamed(finished, 'itr_cia_aberta_2026.zip').result).toBe('SKIPPED');
    });

    it('fails the statements of prior years and the cadastre', async () => {
      const finished = await run(notPublished(), { kind: 'update', groups: ['cvm'] });

      expect(sourceNamed(finished, 'itr_cia_aberta_2025.zip').result).toBe('FAILED');
      expect(sourceNamed(finished, 'cad_cia_aberta.csv').message).toContain('HTTP 404');
    });
  });

  describe('what each source asks for', () => {
    it('COT-07 asks for the yearly file when no quote exists', async () => {
      const provider = new FakeSourceFileProvider();

      await run(provider, { kind: 'update', groups: ['quotes'] });

      expect(provider.requests).toEqual([{ kind: 'quotes', plan: { kind: 'yearly', year: 2026 } }]);
    });

    it('COT-08 asks for each weekday after the last stored session', async () => {
      records.quotes = [aQuote('2026-10-28')];
      const provider = new FakeSourceFileProvider();

      await run(provider, { kind: 'update', groups: ['quotes'] });

      const [request] = provider.requests;
      if (request?.kind !== 'quotes' || request.plan.kind !== 'daily') throw new Error('plano');
      expect(request.plan.days.map(String)).toEqual(['2026-10-29', '2026-10-30']);
    });

    it('starts the CDI on January 1st two years ago on an empty database', async () => {
      const provider = new FakeSourceFileProvider();

      await run(provider, { kind: 'update', groups: ['cdi'] });

      const [request] = provider.requests;
      if (request?.kind !== 'cdi') throw new Error('pedido');
      expect(request.windows.map((window) => [String(window.start), String(window.end)])).toEqual([
        ['2024-01-01', '2026-10-30'],
      ]);
    });

    it('continues the CDI from the day after the last stored point', async () => {
      records.points = [aCdiPoint('2026-10-28')];
      const provider = new FakeSourceFileProvider();

      await run(provider, { kind: 'update', groups: ['cdi'] });

      const [request] = provider.requests;
      if (request?.kind !== 'cdi') throw new Error('pedido');
      expect(String(request.windows[0]?.start)).toBe('2026-10-29');
    });
  });

  describe('upload confirmation', () => {
    const aStoredPreview = async (id: string) => {
      await previews.save(
        UploadPreview.of({
          id,
          fileName: 'cad_cia_aberta.csv',
          storedPath: `/previews/${id}/cad_cia_aberta.csv`,
          detectedType: 'CVM_COMPANIES',
          createdAt: NOW,
        }),
      );
      uploadFiles.files.set(id, `/previews/${id}/cad_cia_aberta.csv`);
    };

    it('imports the stored file under its original name and consumes the preview', async () => {
      await aStoredPreview('a');

      const finished = await run(new FakeSourceFileProvider(), {
        kind: 'upload-confirmation',
        previewIds: ['a'],
      });

      expect(sourceNamed(finished, 'cad_cia_aberta.csv').result).toBe('SUCCEEDED');
      expect(rawFiles.saved).toEqual([
        { sourcePath: '/previews/a/cad_cia_aberta.csv', fileName: 'cad_cia_aberta.csv' },
      ]);
      expect([...imports.imports.values()][0]?.fileName).toBe('cad_cia_aberta.csv');
      expect(previews.previews.size).toBe(0);
      expect(uploadFiles.files.size).toBe(0);
    });

    it('DL-09 reports a failed upload import by file, and other files continue', async () => {
      await aStoredPreview('a');
      await previews.save(
        UploadPreview.of({
          id: 'b',
          fileName: 'ibov2025.csv',
          storedPath: '/previews/b/ibov2025.csv',
          detectedType: 'B3_IBOVESPA',
          createdAt: NOW,
        }),
      );
      pipelines.failing.add('/raw/cad_cia_aberta.csv');

      const finished = await run(new FakeSourceFileProvider(), {
        kind: 'upload-confirmation',
        previewIds: ['a', 'b'],
      });

      expect(sourceNamed(finished, 'cad_cia_aberta.csv').result).toBe('FAILED');
      expect(sourceNamed(finished, 'ibov2025.csv').result).toBe('SUCCEEDED');
    });
  });
});
