import type { DataImportHistoryReader } from '../../ports/data-import-history-reader.port.js';
import type { DataImportHistoryPage } from '../../read-models/data-import-history.read-model.js';
import type { ListDataImportsQuery } from './list-data-imports.query.js';

/** REG-10. */
const PAGE_SIZE = 20;

export class ListDataImportsHandler {
  constructor(private readonly reader: DataImportHistoryReader) {}

  async execute({ page }: ListDataImportsQuery): Promise<DataImportHistoryPage> {
    const { items, totalItems } = await this.reader.read((page - 1) * PAGE_SIZE, PAGE_SIZE);
    return {
      items,
      page,
      pageSize: PAGE_SIZE,
      totalItems,
      totalPages: Math.ceil(totalItems / PAGE_SIZE),
    };
  }
}
