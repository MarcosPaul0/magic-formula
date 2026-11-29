import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type { DataImport } from '../../domain/model/data-import.aggregate.js';
import type { DataImportRepository } from '../../domain/repositories/data-import.repository.js';

export class PrismaDataImportRepository implements DataImportRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(dataImport: DataImport): Promise<void> {
    const row = {
      source: dataImport.source,
      fileName: dataImport.fileName,
      sha256: dataImport.sha256,
      importedAt: dataImport.importedAt,
      recordCount: dataImport.recordCount,
      parserVersion: dataImport.parserVersion,
      result: dataImport.result,
      errorMessage: dataImport.errorMessage ?? null,
    };
    await this.prisma.client().dataImport.upsert({
      where: { id: dataImport.id },
      create: { id: dataImport.id, ...row },
      update: row,
    });
  }

  async hasSucceededWithHash(sha256: string, parserVersion: string): Promise<boolean> {
    const found = await this.prisma.client().dataImport.findFirst({
      where: { sha256, parserVersion, result: 'SUCCEEDED' },
      select: { id: true },
    });
    return found !== null;
  }
}
