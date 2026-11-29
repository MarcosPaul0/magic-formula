import { describe, expect, it } from 'vitest';

import { aDataImport, STARTED_AT } from '../../../../../test/builders/import-records.builder.js';
import { DataImport } from './data-import.aggregate.js';

describe('DataImport', () => {
  it('starts as RUNNING with the audit fields of REG-01', () => {
    const dataImport = aDataImport();

    expect(dataImport.id).toBe('import-1');
    expect(dataImport.source).toBe('CVM_QUARTERLY');
    expect(dataImport.fileName).toBe('itr_cia_aberta_2026.zip');
    expect(dataImport.sha256).toBe('abc123');
    expect(dataImport.importedAt).toBe(STARTED_AT);
    expect(dataImport.parserVersion).toBe('cvm-statement@1');
    expect(dataImport.recordCount).toBe(0);
    expect(dataImport.result).toBe('RUNNING');
    expect(dataImport.errorMessage).toBeUndefined();
  });

  it('succeeds with the record count', () => {
    const dataImport = aDataImport();

    const result = dataImport.succeed(120);

    expect(result.ok).toBe(true);
    expect(dataImport.result).toBe('SUCCEEDED');
    expect(dataImport.recordCount).toBe(120);
  });

  it('fails with the message and no records', () => {
    const dataImport = aDataImport();

    const result = dataImport.fail('Layout do arquivo x mudou: coluna y ausente');

    expect(result.ok).toBe(true);
    expect(dataImport.result).toBe('FAILED');
    expect(dataImport.recordCount).toBe(0);
    expect(dataImport.errorMessage).toBe('Layout do arquivo x mudou: coluna y ausente');
  });

  it('is recorded as SKIPPED when the hash was already imported', () => {
    const dataImport = aDataImport();

    const result = dataImport.skip();

    expect(result.ok).toBe(true);
    expect(dataImport.result).toBe('SKIPPED');
    expect(dataImport.recordCount).toBe(0);
  });

  it.each(['succeed', 'fail', 'skip'] as const)('refuses %s after it has ended', (action) => {
    const dataImport = aDataImport();
    dataImport.succeed(1);

    const result = action === 'succeed' ? dataImport.succeed(2) : dataImport[action]('x');

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_INVALID_IMPORT_TRANSITION');
    expect(dataImport.result).toBe('SUCCEEDED');
    expect(dataImport.recordCount).toBe(1);
  });

  it('restores a stored state as it is', () => {
    const restored = DataImport.restore({
      id: 'import-2',
      source: 'B3_QUOTES',
      fileName: 'COTAHIST_A2026.ZIP',
      sha256: 'def',
      importedAt: STARTED_AT,
      parserVersion: 'cotahist@1',
      recordCount: 9,
      result: 'FAILED',
      errorMessage: 'erro',
    });

    expect(restored.id).toBe('import-2');
    expect(restored.result).toBe('FAILED');
    expect(restored.recordCount).toBe(9);
    expect(restored.errorMessage).toBe('erro');
  });
});
