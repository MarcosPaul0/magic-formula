import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type {
  DataImportHistoryReader,
  DataImportHistorySlice,
} from '../../application/ports/data-import-history-reader.port.js';
import { IMPORT_SOURCES, storedEnum } from './stored-enum.js';

const IMPORT_RESULTS = ['RUNNING', 'SUCCEEDED', 'FAILED', 'SKIPPED'] as const;

export class PrismaDataImportHistoryReader implements DataImportHistoryReader {
  constructor(private readonly prisma: PrismaService) {}

  async read(offset: number, limit: number): Promise<DataImportHistorySlice> {
    const client = this.prisma.client();
    const rows = await client.dataImport.findMany({
      orderBy: [{ importedAt: 'desc' }, { id: 'desc' }],
      skip: offset,
      take: limit,
    });
    return {
      totalItems: await client.dataImport.count(),
      items: rows.map((row) => ({
        id: row.id,
        source: storedEnum(row.source, IMPORT_SOURCES),
        fileName: row.fileName,
        sha256: row.sha256,
        importedAt: row.importedAt,
        recordCount: row.recordCount,
        parserVersion: row.parserVersion,
        result: storedEnum(row.result, IMPORT_RESULTS),
        errorMessage: row.errorMessage ?? undefined,
      })),
    };
  }
}
