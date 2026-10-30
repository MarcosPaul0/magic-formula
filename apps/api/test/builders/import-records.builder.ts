import { DataImport } from '../../src/modules/market-data/domain/model/data-import.aggregate.js';
import { ImportRun } from '../../src/modules/market-data/domain/model/import-run.aggregate.js';

export const STARTED_AT = new Date('2026-10-30T10:00:00.000Z');
export const FINISHED_AT = new Date('2026-10-30T10:05:00.000Z');

export function aDataImport(): DataImport {
  return DataImport.start({
    id: 'import-1',
    source: 'CVM_QUARTERLY',
    fileName: 'itr_cia_aberta_2026.zip',
    sha256: 'abc123',
    importedAt: STARTED_AT,
    parserVersion: 'cvm-statement@1',
  });
}

export function anImportRun(): ImportRun {
  return ImportRun.start({
    id: 'run-1',
    startedAt: STARTED_AT,
    sources: [
      { id: 'cad', source: 'cad_cia_aberta.csv' },
      { id: 'itr', source: 'itr_cia_aberta_2026.zip' },
    ],
  });
}
