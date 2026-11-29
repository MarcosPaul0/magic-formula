import { Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { removeTempFiles, writeTempFile } from '../../../../../test/builders/temp-file.js';
import { NestImportLogger } from './nest-import-logger.adapter.js';
import { Sha256FileHasher } from './sha256-file-hasher.adapter.js';
import { UuidIdGenerator } from './uuid-id-generator.adapter.js';

const ENTRY = {
  file: 'cad_cia_aberta.csv',
  source: 'CVM_COMPANIES',
  recordCount: 495,
  durationMs: 12,
} as const;

describe('Import adapters', () => {
  afterEach(async () => {
    vi.restoreAllMocks();
    await removeTempFiles();
  });

  it('hashes the raw bytes of a file with SHA-256', async () => {
    const path = await writeTempFile('abc.txt', 'abc');

    const hash = await new Sha256FileHasher().sha256(path);

    expect(hash).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('generates a different id each time', () => {
    const ids = new UuidIdGenerator();

    expect(ids.next()).not.toBe(ids.next());
  });

  it('REL-08 logs the structured fields at the level of the result', () => {
    const lines: { level: string; message: unknown }[] = [];
    Logger.overrideLogger({
      log: (message: unknown) => lines.push({ level: 'log', message }),
      error: (message: unknown) => lines.push({ level: 'error', message }),
      warn: () => undefined,
    });
    const logger = new NestImportLogger();

    logger.importStarted(ENTRY);
    logger.importEnded({ ...ENTRY, result: 'SUCCEEDED' });
    logger.importEnded({ ...ENTRY, result: 'FAILED', errorMessage: 'Layout mudou' });
    Logger.overrideLogger(false);

    expect(lines).toEqual([
      { level: 'log', message: { msg: 'importação iniciada', ...ENTRY } },
      { level: 'log', message: { msg: 'importação encerrada', ...ENTRY, result: 'SUCCEEDED' } },
      {
        level: 'error',
        message: {
          msg: 'importação encerrada',
          ...ENTRY,
          result: 'FAILED',
          errorMessage: 'Layout mudou',
        },
      },
    ]);
  });
});
