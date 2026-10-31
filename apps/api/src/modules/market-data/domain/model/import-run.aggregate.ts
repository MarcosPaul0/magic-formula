import { AggregateRoot, err, ok, type Result } from '@mf/shared-kernel';

import { ImportRunSourceNotFoundError } from '../errors/import-run-source-not-found.error.js';
import { InvalidImportTransitionError } from '../errors/invalid-import-transition.error.js';

export type ImportRunStatus = 'RUNNING' | 'SUCCEEDED' | 'FAILED';

export type ImportRunSourceResult =
  'PENDING' | 'RUNNING' | 'SUCCEEDED' | 'NOT_MODIFIED' | 'SKIPPED' | 'FAILED';

export type ImportRunSourceOutcome = 'SUCCEEDED' | 'NOT_MODIFIED' | 'SKIPPED' | 'FAILED';

export interface ImportRunSourceState {
  readonly id: string;
  /** Rótulo mostrado na tela, como `itr_cia_aberta_2026.zip`. */
  readonly source: string;
  readonly result: ImportRunSourceResult;
  readonly message: string | undefined;
}

export interface ImportRunState {
  readonly id: string;
  readonly status: ImportRunStatus;
  readonly startedAt: Date;
  readonly finishedAt: Date | undefined;
  readonly sources: readonly ImportRunSourceState[];
}

export interface NewImportRunProps {
  readonly id: string;
  readonly startedAt: Date;
  readonly sources: readonly Pick<ImportRunSourceState, 'id' | 'source'>[];
}

type SourceTransitionResult = Result<
  void,
  InvalidImportTransitionError | ImportRunSourceNotFoundError
>;

const INTERRUPTED_MESSAGE =
  'A execução foi interrompida porque o aplicativo reiniciou. Inicie uma nova atualização.';
const UNEXPECTED_FAILURE_MESSAGE =
  'A execução parou por um erro inesperado. Inicie uma nova atualização.';

function isFinished(source: ImportRunSourceState): boolean {
  return source.result !== 'PENDING' && source.result !== 'RUNNING';
}

/** DL-01, DL-09 e DL-11: andamento de uma atualização; a falha de uma fonte não para as outras. */
export class ImportRun extends AggregateRoot<string> {
  private constructor(private state: ImportRunState) {
    super(state.id);
  }

  static start(props: NewImportRunProps): ImportRun {
    return new ImportRun({
      id: props.id,
      status: 'RUNNING',
      startedAt: props.startedAt,
      finishedAt: undefined,
      sources: props.sources.map((source) => ({
        ...source,
        result: 'PENDING',
        message: undefined,
      })),
    });
  }

  static restore(state: ImportRunState): ImportRun {
    return new ImportRun(state);
  }

  beginSource(sourceId: string): SourceTransitionResult {
    return this.moveSource(sourceId, 'PENDING', { result: 'RUNNING', message: undefined });
  }

  completeSource(
    sourceId: string,
    outcome: ImportRunSourceOutcome,
    message?: string,
  ): SourceTransitionResult {
    return this.moveSource(sourceId, 'RUNNING', { result: outcome, message });
  }

  /** O resultado vem das fontes: uma única `FAILED` marca a execução como falha. */
  finish(finishedAt: Date): Result<void, InvalidImportTransitionError> {
    const hasOpenSource = !this.state.sources.every(isFinished);
    if (this.state.status !== 'RUNNING' || hasOpenSource) {
      return err(new InvalidImportTransitionError('A execução', this.state.status, 'finalizada'));
    }
    const hasFailure = this.state.sources.some((source) => source.result === 'FAILED');
    this.state = { ...this.state, status: hasFailure ? 'FAILED' : 'SUCCEEDED', finishedAt };
    return ok(undefined);
  }

  /** DL-11: uma execução presa em `RUNNING` no boot não pode bloquear a próxima. */
  failInterrupted(finishedAt: Date): Result<void, InvalidImportTransitionError> {
    return this.failOpenSources(finishedAt, INTERRUPTED_MESSAGE);
  }

  /** DL-12: o processamento em segundo plano parou por uma exceção que nada mais recebe. */
  failUnexpectedly(finishedAt: Date): Result<void, InvalidImportTransitionError> {
    return this.failOpenSources(finishedAt, UNEXPECTED_FAILURE_MESSAGE);
  }

  private failOpenSources(
    finishedAt: Date,
    message: string,
  ): Result<void, InvalidImportTransitionError> {
    if (this.state.status !== 'RUNNING') {
      return err(new InvalidImportTransitionError('A execução', this.state.status, 'FAILED'));
    }
    const sources = this.state.sources.map((source) =>
      isFinished(source) ? source : { ...source, result: 'FAILED' as const, message },
    );
    this.state = { ...this.state, status: 'FAILED', finishedAt, sources };
    return ok(undefined);
  }

  private moveSource(
    sourceId: string,
    expected: ImportRunSourceResult,
    next: Pick<ImportRunSourceState, 'result' | 'message'>,
  ): SourceTransitionResult {
    const source = this.state.sources.find((candidate) => candidate.id === sourceId);
    if (!source) return err(new ImportRunSourceNotFoundError(sourceId));
    if (source.result !== expected) {
      return err(new InvalidImportTransitionError(source.source, source.result, next.result));
    }
    const sources = this.state.sources.map((candidate) =>
      candidate.id === sourceId ? { ...candidate, ...next } : candidate,
    );
    this.state = { ...this.state, sources };
    return ok(undefined);
  }

  get status(): ImportRunStatus {
    return this.state.status;
  }

  get startedAt(): Date {
    return this.state.startedAt;
  }

  get finishedAt(): Date | undefined {
    return this.state.finishedAt;
  }

  get sources(): readonly ImportRunSourceState[] {
    return this.state.sources;
  }
}
