import { describe, expect, it } from 'vitest';

import {
  anImportRun,
  FINISHED_AT,
  STARTED_AT,
} from '../../../../../test/builders/import-records.builder.js';
import { ImportRun } from './import-run.aggregate.js';

function runWithAllSourcesEnded(lastOutcome: 'SUCCEEDED' | 'NOT_MODIFIED' | 'FAILED'): ImportRun {
  const run = anImportRun();
  run.beginSource('cad');
  run.completeSource('cad', 'SUCCEEDED');
  run.beginSource('itr');
  run.completeSource('itr', lastOutcome, lastOutcome === 'FAILED' ? 'falhou' : undefined);
  return run;
}

function resultOf(run: ImportRun, sourceId: string): string | undefined {
  return run.sources.find((source) => source.id === sourceId)?.result;
}

describe('ImportRun', () => {
  it('starts RUNNING with every source PENDING', () => {
    const run = anImportRun();

    expect(run.status).toBe('RUNNING');
    expect(run.startedAt).toBe(STARTED_AT);
    expect(run.finishedAt).toBeUndefined();
    expect(run.sources.map((source) => source.result)).toEqual(['PENDING', 'PENDING']);
  });

  it('moves a source from PENDING to RUNNING and then to its outcome with the message', () => {
    const run = anImportRun();

    run.beginSource('itr');
    const running = resultOf(run, 'itr');
    run.completeSource('itr', 'FAILED', 'Fonte fora do ar');

    expect(running).toBe('RUNNING');
    expect(run.sources[1]).toEqual({
      id: 'itr',
      source: 'itr_cia_aberta_2026.zip',
      result: 'FAILED',
      message: 'Fonte fora do ar',
    });
    expect(resultOf(run, 'cad')).toBe('PENDING');
  });

  it('refuses to end a source that has not begun', () => {
    const run = anImportRun();

    const result = run.completeSource('itr', 'SUCCEEDED');

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_INVALID_IMPORT_TRANSITION');
    expect(resultOf(run, 'itr')).toBe('PENDING');
  });

  it('refuses to begin a source twice', () => {
    const run = anImportRun();
    run.beginSource('itr');

    expect(run.beginSource('itr').ok).toBe(false);
  });

  it('refuses a source outside the run', () => {
    const result = anImportRun().beginSource('fca');

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_RUN_SOURCE_NOT_FOUND');
  });

  it('finishes as SUCCEEDED when no source failed', () => {
    const run = runWithAllSourcesEnded('NOT_MODIFIED');

    const result = run.finish(FINISHED_AT);

    expect(result.ok).toBe(true);
    expect(run.status).toBe('SUCCEEDED');
    expect(run.finishedAt).toBe(FINISHED_AT);
  });

  it('finishes as FAILED when one source failed', () => {
    const run = runWithAllSourcesEnded('FAILED');

    run.finish(FINISHED_AT);

    expect(run.status).toBe('FAILED');
  });

  it('refuses to finish while a source is open', () => {
    const run = anImportRun();

    const result = run.finish(FINISHED_AT);

    expect(result.ok).toBe(false);
    expect(run.status).toBe('RUNNING');
  });

  it('refuses to finish twice', () => {
    const run = runWithAllSourcesEnded('SUCCEEDED');
    run.finish(FINISHED_AT);

    expect(run.finish(FINISHED_AT).ok).toBe(false);
  });

  it('fails the open sources when interrupted and keeps the ended ones', () => {
    const run = anImportRun();
    run.beginSource('cad');
    run.completeSource('cad', 'SUCCEEDED');
    run.beginSource('itr');

    const result = run.failInterrupted(FINISHED_AT);

    expect(result.ok).toBe(true);
    expect(run.status).toBe('FAILED');
    expect(run.finishedAt).toBe(FINISHED_AT);
    expect(resultOf(run, 'cad')).toBe('SUCCEEDED');
    expect(resultOf(run, 'itr')).toBe('FAILED');
    expect(run.sources[1]?.message).toContain('interrompida');
  });

  it('refuses to interrupt a run that has ended', () => {
    const run = runWithAllSourcesEnded('SUCCEEDED');
    run.finish(FINISHED_AT);

    const result = run.failInterrupted(FINISHED_AT);

    expect(result.ok).toBe(false);
    expect(run.status).toBe('SUCCEEDED');
  });

  it('restores a stored state as it is', () => {
    const restored = ImportRun.restore({
      id: 'run-2',
      status: 'FAILED',
      startedAt: STARTED_AT,
      finishedAt: FINISHED_AT,
      sources: [{ id: 'a', source: 'a.csv', result: 'FAILED', message: 'x' }],
    });

    expect(restored.id).toBe('run-2');
    expect(restored.status).toBe('FAILED');
    expect(restored.sources).toHaveLength(1);
  });
});

describe('DL-12 ImportRun', () => {
  const NOW = new Date('2026-10-30T10:00:00.000Z');
  const aRun = () =>
    ImportRun.start({ id: 'r', startedAt: NOW, sources: [{ id: 's', source: 'CDI' }] });

  it('fails the run and its open sources with a message about the unexpected error', () => {
    const run = aRun();

    const result = run.failUnexpectedly(NOW);

    expect(result.ok).toBe(true);
    expect(run.status).toBe('FAILED');
    expect(run.finishedAt).toEqual(NOW);
    expect(run.sources[0]).toMatchObject({ result: 'FAILED' });
    expect(run.sources[0]?.message).toContain('erro inesperado');
  });

  it('refuses a run that already ended', () => {
    const run = aRun();
    run.failUnexpectedly(NOW);

    expect(run.failUnexpectedly(NOW).ok).toBe(false);
  });
});
