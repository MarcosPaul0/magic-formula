import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type { ImportRun } from '../../domain/model/import-run.aggregate.js';
import type { ImportRunRepository } from '../../domain/repositories/import-run.repository.js';
import { upsertInBatches } from './batched-upsert.js';
import { toImportRun } from './import-run.mapper.js';

const SOURCES_IN_ORDER = { sources: { orderBy: { id: 'asc' } } } as const;

export class PrismaImportRunRepository implements ImportRunRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(run: ImportRun): Promise<void> {
    const client = this.prisma.client();
    const row = {
      status: run.status,
      startedAt: run.startedAt,
      finishedAt: run.finishedAt ?? null,
    };
    await client.importRun.upsert({
      where: { id: run.id },
      create: { id: run.id, ...row },
      update: row,
    });
    await upsertInBatches(
      client,
      {
        table: 'market_data_import_run_source',
        columns: ['id', 'run_id', 'source', 'result', 'message'],
        keyColumns: ['id'],
        toValues: (source: ImportRun['sources'][number]) => [
          source.id,
          run.id,
          source.source,
          source.result,
          source.message ?? null,
        ],
      },
      run.sources,
    );
  }

  async findById(id: string): Promise<ImportRun | undefined> {
    const row = await this.prisma.client().importRun.findUnique({
      where: { id },
      include: SOURCES_IN_ORDER,
    });
    return row ? toImportRun(row) : undefined;
  }

  async findRunning(): Promise<readonly ImportRun[]> {
    const rows = await this.prisma.client().importRun.findMany({
      where: { status: 'RUNNING' },
      include: SOURCES_IN_ORDER,
    });
    return rows.map(toImportRun);
  }
}
