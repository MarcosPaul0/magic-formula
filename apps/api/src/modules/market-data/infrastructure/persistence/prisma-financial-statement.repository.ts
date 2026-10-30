import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type { FinancialStatement } from '../../domain/model/financial-statement.aggregate.js';
import type {
  FinancialStatementRepository,
  StatementDocumentKey,
} from '../../domain/repositories/financial-statement.repository.js';
import { upsertInBatches } from './batched-upsert.js';
import {
  linesOf,
  SHARE_COUNT_TARGET,
  STATEMENT_LINE_TARGET,
  STATEMENT_TARGET,
  toStatementHeader,
} from './financial-statement.mapper.js';

/** Cada documento vira 3 variáveis no `WHERE`; o limite evita consultas enormes num ZIP anual. */
const DOCUMENTS_PER_QUERY = 300;

export class PrismaFinancialStatementRepository implements FinancialStatementRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findVersionsOfDocuments(
    documents: readonly StatementDocumentKey[],
  ): Promise<readonly FinancialStatement[]> {
    const found: FinancialStatement[] = [];
    for (let start = 0; start < documents.length; start += DOCUMENTS_PER_QUERY) {
      const page = documents.slice(start, start + DOCUMENTS_PER_QUERY);
      const rows = await this.prisma.client().financialStatement.findMany({
        where: {
          OR: page.map((document) => ({
            cnpj: document.cnpj.value,
            referenceDate: document.referenceDate.toString(),
            type: document.type,
          })),
        },
      });
      found.push(...rows.map(toStatementHeader));
    }
    return found;
  }

  /** As linhas têm FK para a demonstração: os cabeçalhos entram primeiro. */
  async saveAll(statements: readonly FinancialStatement[]): Promise<void> {
    const client = this.prisma.client();
    await upsertInBatches(client, STATEMENT_TARGET, statements);
    await upsertInBatches(client, STATEMENT_LINE_TARGET, statements.flatMap(linesOf));
    const withShareCount = statements.filter((statement) => statement.shareCount !== undefined);
    await upsertInBatches(client, SHARE_COUNT_TARGET, withShareCount);
  }
}
