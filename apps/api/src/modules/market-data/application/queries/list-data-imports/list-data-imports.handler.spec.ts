import { describe, expect, it } from 'vitest';

import { FakeDataImportHistoryReader } from '../../../../../../test/fakes/fake-data-import-history.reader.js';
import type { DataImportHistoryItem } from '../../read-models/data-import-history.read-model.js';
import { ListDataImportsHandler } from './list-data-imports.handler.js';

function history(size: number): readonly DataImportHistoryItem[] {
  return Array.from({ length: size }, (_, index) => ({
    id: `import-${String(index)}`,
    source: 'CVM_COMPANIES',
    fileName: 'cad_cia_aberta.csv',
    sha256: 'abc',
    importedAt: new Date('2026-10-30T10:00:00.000Z'),
    recordCount: 1,
    parserVersion: 'cvm-company@1',
    result: 'SUCCEEDED',
    errorMessage: undefined,
  }));
}

describe('REG-10 ListDataImportsHandler', () => {
  it('answers pages of 20 with the totals', async () => {
    const handler = new ListDataImportsHandler(new FakeDataImportHistoryReader(history(41)));

    const page = await handler.execute({ page: 2 });

    expect(page.items.map((item) => item.id)).toEqual(
      history(41)
        .slice(20, 40)
        .map((item) => item.id),
    );
    expect(page).toMatchObject({ page: 2, pageSize: 20, totalItems: 41, totalPages: 3 });
  });

  it('answers an empty page with no pages for an empty history', async () => {
    const page = await new ListDataImportsHandler(new FakeDataImportHistoryReader()).execute({
      page: 1,
    });

    expect(page).toEqual({ items: [], page: 1, pageSize: 20, totalItems: 0, totalPages: 0 });
  });
});
