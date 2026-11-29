import { AggregateRoot, err, ok, type Result } from '@mf/shared-kernel';

import { InvalidImportTransitionError } from '../errors/invalid-import-transition.error.js';
import type { ImportSource } from '../value-objects/import-source.vo.js';

export type DataImportResult = 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'SKIPPED';

export interface NewDataImportProps {
  readonly id: string;
  readonly source: ImportSource;
  readonly fileName: string;
  readonly sha256: string;
  readonly importedAt: Date;
  readonly parserVersion: string;
}

export interface DataImportState extends NewDataImportProps {
  readonly recordCount: number;
  readonly result: DataImportResult;
  readonly errorMessage: string | undefined;
}

/** REG-01: registro de auditoria de cada arquivo; REL-02 usa o hash com resultado `SUCCEEDED`. */
export class DataImport extends AggregateRoot<string> {
  private constructor(private state: DataImportState) {
    super(state.id);
  }

  static start(props: NewDataImportProps): DataImport {
    return new DataImport({ ...props, recordCount: 0, result: 'RUNNING', errorMessage: undefined });
  }

  static restore(state: DataImportState): DataImport {
    return new DataImport(state);
  }

  succeed(recordCount: number): Result<void, InvalidImportTransitionError> {
    return this.finish('SUCCEEDED', { recordCount, errorMessage: undefined });
  }

  fail(errorMessage: string): Result<void, InvalidImportTransitionError> {
    return this.finish('FAILED', { recordCount: 0, errorMessage });
  }

  skip(): Result<void, InvalidImportTransitionError> {
    return this.finish('SKIPPED', { recordCount: 0, errorMessage: undefined });
  }

  private finish(
    result: DataImportResult,
    outcome: Pick<DataImportState, 'recordCount' | 'errorMessage'>,
  ): Result<void, InvalidImportTransitionError> {
    if (this.state.result !== 'RUNNING') {
      return err(new InvalidImportTransitionError('A importação', this.state.result, result));
    }
    this.state = { ...this.state, ...outcome, result };
    return ok(undefined);
  }

  get source(): ImportSource {
    return this.state.source;
  }

  get fileName(): string {
    return this.state.fileName;
  }

  get sha256(): string {
    return this.state.sha256;
  }

  get importedAt(): Date {
    return this.state.importedAt;
  }

  get parserVersion(): string {
    return this.state.parserVersion;
  }

  get recordCount(): number {
    return this.state.recordCount;
  }

  get result(): DataImportResult {
    return this.state.result;
  }

  get errorMessage(): string | undefined {
    return this.state.errorMessage;
  }
}
