import { LocalDate } from '@mf/shared-kernel';

import { businessDateOf } from '../../../../shared/infrastructure/clock/system-clock.js';
import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type {
  DataStatusReader,
  DataStatusSnapshot,
} from '../../application/ports/data-status-reader.port.js';
import type { ImportSource } from '../../domain/value-objects/import-source.vo.js';

const STATEMENT_SOURCES: readonly ImportSource[] = ['CVM_QUARTERLY', 'CVM_ANNUAL'];
const CADASTRE_SOURCES: readonly ImportSource[] = ['CVM_COMPANIES'];

function toLocalDate(stored: string | null): LocalDate | undefined {
  if (stored === null) return undefined;
  const date = LocalDate.parse(stored);
  if (!date.ok) throw date.error;
  return date.value;
}

export class PrismaDataStatusReader implements DataStatusReader {
  constructor(private readonly prisma: PrismaService) {}

  async read(): Promise<DataStatusSnapshot> {
    const client = this.prisma.client();
    const quotes = await client.dailyQuote.aggregate({ _max: { sessionDate: true } });
    const statements = await client.financialStatement.aggregate({ _max: { receivedAt: true } });
    return {
      lastSession: toLocalDate(quotes._max.sessionDate),
      lastStatementReceivedAt: toLocalDate(statements._max.receivedAt),
      lastStatementImportDate: await this.lastSucceededImportDate(STATEMENT_SOURCES),
      lastCadastreImportDate: await this.lastSucceededImportDate(CADASTRE_SOURCES),
    };
  }

  private async lastSucceededImportDate(
    sources: readonly ImportSource[],
  ): Promise<LocalDate | undefined> {
    const { _max } = await this.prisma.client().dataImport.aggregate({
      where: { source: { in: [...sources] }, result: 'SUCCEEDED' },
      _max: { importedAt: true },
    });
    return _max.importedAt ? businessDateOf(_max.importedAt) : undefined;
  }
}
