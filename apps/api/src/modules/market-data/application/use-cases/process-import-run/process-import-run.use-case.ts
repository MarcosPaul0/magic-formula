import { type Clock, LocalDate, type Result } from '@mf/shared-kernel';

import { PreviewNotFoundError } from '../../../domain/errors/preview-not-found.error.js';
import type {
  ImportRun,
  ImportRunSourceOutcome,
} from '../../../domain/model/import-run.aggregate.js';
import type { ImportRunRepository } from '../../../domain/repositories/import-run.repository.js';
import type { MarketRecordsRepository } from '../../../domain/repositories/market-records.repository.js';
import type { UploadPreviewRepository } from '../../../domain/repositories/upload-preview.repository.js';
import { CdiRequestPlanner } from '../../../domain/services/cdi-request.planner.js';
import { QuoteUpdatePlanner } from '../../../domain/services/quote-update.planner.js';
import type { ImportSource } from '../../../domain/value-objects/import-source.vo.js';
import type { RawFileStore } from '../../ports/raw-file-store.port.js';
import type {
  SourceFile,
  SourceFileProvider,
  SourceRequest,
} from '../../ports/source-file-provider.port.js';
import type { UploadFileStore } from '../../ports/upload-file-store.port.js';
import type { ImportFileUseCase } from '../import-file/import-file.use-case.js';
import type { ImportRunTask, PlannedImportSource } from '../start-import-run/import-run-task.js';
import type { ProcessImportRunCommand } from './process-import-run.command.js';

/** Âncora do passo a passo de upload em `/dados` (REG-09). */
export const UPLOAD_STEPS_LINK = '/dados#envio-manual';

/** Spec: o CDI começa em 1º de janeiro de dois anos atrás. */
const CDI_YEARS_BACK = 2;

const NO_NEW_DATA_MESSAGE = 'Nenhum dado novo nas fontes oficiais.';
const NOT_YET_PUBLISHED_MESSAGE = 'A CVM ainda não publicou este arquivo. Nada a importar.';
const NOT_PUBLISHED_MESSAGE = 'A fonte oficial não tem este arquivo (HTTP 404).';

interface SourceResult {
  readonly outcome: ImportRunSourceOutcome;
  readonly message?: string;
}

export interface ProcessImportRunDependencies {
  readonly runs: ImportRunRepository;
  readonly importFile: Pick<ImportFileUseCase, 'execute'>;
  readonly provider: SourceFileProvider;
  readonly rawFiles: RawFileStore;
  readonly records: Pick<MarketRecordsRepository, 'lastSessionDate' | 'lastBenchmarkDate'>;
  readonly previews: UploadPreviewRepository;
  readonly uploadFiles: UploadFileStore;
  readonly clock: Clock;
}

function ensureApplied(result: Result<void>): void {
  // A sequência de transições é deste caso de uso: uma recusa aqui é bug, não erro esperado.
  if (!result.ok) throw result.error;
}

function firstDayOfYear(year: number): LocalDate {
  const date = LocalDate.of(year, 1, 1);
  if (!date.ok) throw date.error;
  return date.value;
}

/** DL-09: a mensagem diz o que houve e aponta o envio manual. O CDI não aceita upload (design). */
function failureMessage(task: ImportRunTask, label: string, reason: string): string {
  if (task.kind === 'cdi') {
    return `${reason} Tente de novo mais tarde; os outros arquivos podem ser enviados em ${UPLOAD_STEPS_LINK}.`;
  }
  return `${reason} Envie ${label} manualmente em ${UPLOAD_STEPS_LINK}.`;
}

function reasonOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** DL-01 e DL-09: processa cada fonte em sequência; a falha de uma não impede as outras. */
export class ProcessImportRunUseCase {
  constructor(private readonly deps: ProcessImportRunDependencies) {}

  async execute({ runId, sources }: ProcessImportRunCommand): Promise<void> {
    const run = await this.deps.runs.findById(runId);
    if (!run) throw new RangeError(`Execução ${runId} não existe`);
    for (const source of sources) await this.processSource(run, source);
    ensureApplied(run.finish(this.deps.clock.now()));
    await this.deps.runs.save(run);
  }

  private async processSource(run: ImportRun, source: PlannedImportSource): Promise<void> {
    ensureApplied(run.beginSource(source.sourceId));
    const { outcome, message } = await this.resultOf(run, source);
    ensureApplied(run.completeSource(source.sourceId, outcome, message));
    await this.deps.runs.save(run);
  }

  /** Exceção inesperada também fica presa à fonte: a execução sempre termina. */
  private async resultOf(
    run: ImportRun,
    { task, label }: PlannedImportSource,
  ): Promise<SourceResult> {
    try {
      await this.deps.runs.save(run);
      const result = await this.runTask(task);
      if (result.outcome !== 'FAILED') return result;
      return { outcome: 'FAILED', message: failureMessage(task, label, result.message ?? '') };
    } catch (error) {
      return { outcome: 'FAILED', message: failureMessage(task, label, reasonOf(error)) };
    }
  }

  private async runTask(task: ImportRunTask): Promise<SourceResult> {
    if (task.kind === 'upload') return this.importUpload(task.previewId);
    const fetched = await this.deps.provider.fetch(await this.requestOf(task));
    if (!fetched.ok) return { outcome: 'FAILED', message: fetched.error.message };
    switch (fetched.value.kind) {
      case 'files':
        return this.importDownloads(fetched.value.files);
      case 'not-modified':
        return { outcome: 'NOT_MODIFIED' };
      case 'no-new-data':
        return { outcome: 'NOT_MODIFIED', message: NO_NEW_DATA_MESSAGE };
      case 'not-published':
        return this.notPublishedResult(task);
    }
  }

  /**
   * [Adaptação B3] O arquivo do ano corrente pode ainda não existir (DFP só sai no ano seguinte).
   * Isso não é falha: de outro modo, a atualização falharia todo ano até a primeira publicação.
   */
  private notPublishedResult(task: ImportRunTask): SourceResult {
    const isCurrentYearStatement =
      task.kind === 'statements' && task.year === this.deps.clock.today().year;
    if (isCurrentYearStatement) return { outcome: 'SKIPPED', message: NOT_YET_PUBLISHED_MESSAGE };
    return { outcome: 'FAILED', message: NOT_PUBLISHED_MESSAGE };
  }

  private async requestOf(
    task: Exclude<ImportRunTask, { kind: 'upload' }>,
  ): Promise<SourceRequest> {
    if (task.kind === 'quotes') {
      const lastSession = await this.deps.records.lastSessionDate();
      return {
        kind: 'quotes',
        plan: QuoteUpdatePlanner.plan(lastSession, this.deps.clock.today()),
      };
    }
    if (task.kind === 'cdi') return { kind: 'cdi', windows: await this.cdiWindows() };
    return task;
  }

  private async cdiWindows(): Promise<ReturnType<typeof CdiRequestPlanner.windows>> {
    const today = this.deps.clock.today();
    const lastPoint = await this.deps.records.lastBenchmarkDate('CDI');
    const from = lastPoint?.plusDays(1) ?? firstDayOfYear(today.year - CDI_YEARS_BACK);
    return CdiRequestPlanner.windows(from, today);
  }

  /** Para no primeiro erro: importar os dias seguintes deixaria um buraco que o plano não refaz. */
  private async importDownloads(files: readonly SourceFile[]): Promise<SourceResult> {
    let hasImportedRecords = false;
    let completedCount = 0;
    try {
      for (const file of files) {
        const imported = await this.importStored(file.importSource, file.filePath, file.fileName);
        if (imported.outcome === 'FAILED') return imported;
        hasImportedRecords ||= imported.outcome === 'SUCCEEDED';
        await this.deps.provider.confirmImported(file);
        completedCount += 1;
      }
      return { outcome: hasImportedRecords ? 'SUCCEEDED' : 'SKIPPED' };
    } finally {
      // DL-14: sem validadores confirmados, a próxima execução baixa estes dias de novo.
      await this.deps.provider.discard(files.slice(completedCount));
    }
  }

  /** Uma tentativa por prévia: o arquivo vai para `data/raw/`, e uma falha pede novo envio. */
  private async importUpload(previewId: string): Promise<SourceResult> {
    const preview = await this.deps.previews.findById(previewId);
    if (!preview) {
      return { outcome: 'FAILED', message: new PreviewNotFoundError(previewId).message };
    }
    const result = await this.importStored(
      preview.detectedType,
      preview.storedPath,
      preview.fileName,
    );
    await this.deps.previews.delete(previewId);
    await this.deps.uploadFiles.delete(previewId);
    return result;
  }

  /** backend-nestjs.md: o arquivo fica em `data/raw/` antes de ser processado. */
  private async importStored(
    source: ImportSource,
    filePath: string,
    fileName: string,
  ): Promise<SourceResult> {
    const stored = await this.deps.rawFiles.save(filePath, fileName);
    if (!stored.ok) return { outcome: 'FAILED', message: stored.error.message };
    const imported = await this.deps.importFile.execute({
      source,
      fileName,
      filePath: stored.value,
    });
    if (!imported.ok) return { outcome: 'FAILED', message: imported.error.message };
    return { outcome: imported.value.result };
  }
}
