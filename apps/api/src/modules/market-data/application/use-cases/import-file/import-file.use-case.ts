import {
  type Clock,
  type DomainError,
  err,
  ok,
  type Result,
  type UnitOfWork,
} from '@mf/shared-kernel';

import { ImportWriteFailedError } from '../../../domain/errors/import-write-failed.error.js';
import {
  DataImport,
  type NewDataImportProps,
} from '../../../domain/model/data-import.aggregate.js';
import type { DataImportRepository } from '../../../domain/repositories/data-import.repository.js';
import type { FileHasher } from '../../ports/file-hasher.port.js';
import type { IdGenerator } from '../../ports/id-generator.port.js';
import type { ImportEndLogEntry, ImportLogger } from '../../ports/import-logger.port.js';
import type { ImportFileCommand } from './import-file.command.js';
import type { ImportPipelines, PreparedImport } from './import-pipeline.js';

export interface ImportFileOutcome {
  readonly dataImportId: string;
  readonly result: 'SUCCEEDED' | 'SKIPPED';
  readonly recordCount: number;
}

export interface ImportFileDependencies {
  readonly pipelines: ImportPipelines;
  readonly imports: DataImportRepository;
  readonly hasher: FileHasher;
  readonly ids: IdGenerator;
  readonly unitOfWork: UnitOfWork;
  readonly clock: Clock;
  readonly logger: ImportLogger;
}

function reasonOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** RNF-CON-01 e 02: único caminho de escrita, usado por download e upload (UPL-11). */
export class ImportFileUseCase {
  constructor(private readonly deps: ImportFileDependencies) {}

  async execute(command: ImportFileCommand): Promise<Result<ImportFileOutcome>> {
    const startedAt = this.deps.clock.now();
    const props: NewDataImportProps = {
      id: this.deps.ids.next(),
      source: command.source,
      fileName: command.fileName,
      sha256: await this.deps.hasher.sha256(command.filePath),
      importedAt: startedAt,
      parserVersion: this.deps.pipelines[command.source].parserVersion,
    };
    this.deps.logger.importStarted({
      file: command.fileName,
      source: command.source,
      recordCount: 0,
      durationMs: 0,
    });
    // UNI-25: parser novo relê o mesmo arquivo; senão a base nunca recebe o que ele passou a gravar.
    if (await this.deps.imports.hasSucceededWithHash(props.sha256, props.parserVersion)) {
      return this.skip(props);
    }
    const prepared = await this.prepare(command);
    if (!prepared.ok) return this.recordFailure(props, prepared.error);
    return this.write(props, prepared.value);
  }

  /** Fora de transação: o parse leva minutos e o better-sqlite3 tem uma só conexão. */
  private async prepare(command: ImportFileCommand): Promise<Result<PreparedImport>> {
    try {
      return await this.deps.pipelines[command.source].prepare(command.filePath);
    } catch (error) {
      return err(new ImportWriteFailedError(command.fileName, reasonOf(error)));
    }
  }

  private async skip(props: NewDataImportProps): Promise<Result<ImportFileOutcome>> {
    const dataImport = DataImport.start(props);
    const skipped = dataImport.skip();
    if (!skipped.ok) return skipped;
    await this.deps.imports.save(dataImport);
    this.logEnd(props, { result: 'SKIPPED', recordCount: 0 });
    return ok({ dataImportId: props.id, result: 'SKIPPED', recordCount: 0 });
  }

  private async write(
    props: NewDataImportProps,
    prepared: PreparedImport,
  ): Promise<Result<ImportFileOutcome>> {
    const { recordCount } = prepared;
    try {
      const written = await this.deps.unitOfWork.run(async () => {
        await prepared.write();
        const dataImport = DataImport.start(props);
        const succeeded = dataImport.succeed(recordCount);
        if (!succeeded.ok) return succeeded;
        await this.deps.imports.save(dataImport);
        return ok(undefined);
      });
      if (!written.ok) return await this.recordFailure(props, written.error);
    } catch (error) {
      const failure = new ImportWriteFailedError(props.fileName, reasonOf(error));
      return this.recordFailure(props, failure);
    }
    this.logEnd(props, { result: 'SUCCEEDED', recordCount });
    return ok({ dataImportId: props.id, result: 'SUCCEEDED', recordCount });
  }

  /**
   * Depois do rollback, nunca dentro da transação: o cliente base esperaria a única conexão, presa
   * à própria transação, e tudo travaria até o timeout. Por isso o registro nasce de novo aqui.
   */
  private async recordFailure(
    props: NewDataImportProps,
    failure: DomainError,
  ): Promise<Result<ImportFileOutcome>> {
    const dataImport = DataImport.start(props);
    const failed = dataImport.fail(failure.message);
    if (!failed.ok) return failed;
    await this.deps.imports.save(dataImport);
    this.logEnd(props, { result: 'FAILED', recordCount: 0, errorMessage: failure.message });
    return err(failure);
  }

  private logEnd(
    props: NewDataImportProps,
    outcome: Pick<ImportEndLogEntry, 'result' | 'recordCount' | 'errorMessage'>,
  ): void {
    this.deps.logger.importEnded({
      file: props.fileName,
      source: props.source,
      durationMs: this.deps.clock.now().getTime() - props.importedAt.getTime(),
      ...outcome,
    });
  }
}
