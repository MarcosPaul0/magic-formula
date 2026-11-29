import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { DomainError, err } from '@mf/shared-kernel';

import { StatementVersionPolicy } from '../../src/modules/market-data/domain/policies/statement-version.policy.js';
import { PrismaFinancialStatementRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-financial-statement.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { PrismaUnitOfWork } from '../../src/shared/infrastructure/prisma/transaction.js';
import { localDate } from '../builders/dates.js';
import { aFinancialStatement, aStatementLine } from '../builders/financial-statement.builder.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

class RejectedWriteError extends DomainError {
  constructor() {
    super('REJECTED_WRITE', 'Escrita de teste rejeitada.');
  }
}

const WEG_DOCUMENT = {
  cnpj: aFinancialStatement().build().cnpj,
  referenceDate: localDate('2026-06-30'),
  type: 'QUARTERLY',
} as const;

describe('PrismaFinancialStatementRepository', () => {
  let database: TestDatabase;
  let prisma: PrismaService;
  let repository: PrismaFinancialStatementRepository;

  const storedStatements = () =>
    prisma.financialStatement.findMany({ orderBy: { version: 'asc' } });

  const storedLinesOfVersion = (version: number) =>
    prisma.statementLine.findMany({ where: { version } });

  /** O mesmo caminho do caso de uso: política sobre o guardado mais o que chegou. */
  const importVersions = async (
    ...incoming: readonly ReturnType<ReturnType<typeof aFinancialStatement>['build']>[]
  ) => {
    const stored = await repository.findVersionsOfDocuments([WEG_DOCUMENT]);
    await repository.saveAll(StatementVersionPolicy.reconcile(stored, incoming));
  };

  beforeAll(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
    repository = new PrismaFinancialStatementRepository(prisma);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  it('stores the header, the lines and the share count of a version with canonical values', async () => {
    const statement = aFinancialStatement()
      .withLines([aStatementLine('3.05', '3805395000')])
      .withShareCount('4197317998')
      .build();

    await importVersions(statement);

    expect(await storedStatements()).toEqual([
      {
        cnpj: '84429695000111',
        referenceDate: '2026-06-30',
        version: 1,
        type: 'QUARTERLY',
        receivedAt: '2026-08-12',
        link: 'http://www.rad.cvm.gov.br/documento',
        isCurrent: true,
        cvmCode: '005410',
      },
    ]);
    expect(await storedLinesOfVersion(1)).toEqual([
      {
        cnpj: '84429695000111',
        referenceDate: '2026-06-30',
        version: 1,
        type: 'QUARTERLY',
        scope: 'CONSOLIDATED',
        accountCode: '3.05',
        periodOrder: 'LATEST',
        periodStart: '2026-01-01',
        periodEnd: '2026-06-30',
        description: 'Resultado Antes do Resultado Financeiro e dos Tributos',
        value: '3805395000',
      },
    ]);
    expect(await prisma.shareCount.findFirst()).toMatchObject({
      commonPaidIn: '4197317998',
      preferredPaidIn: '0',
      commonTreasury: '1488307',
      preferredTreasury: '0',
    });
  });

  it('STM-05 marks a later version as current and keeps the previous one with its lines', async () => {
    await importVersions(
      aFinancialStatement()
        .withVersion(1)
        .withReceivedAt('2026-08-01')
        .withLines([aStatementLine()])
        .build(),
    );

    await importVersions(
      aFinancialStatement()
        .withVersion(2)
        .withReceivedAt('2026-09-01')
        .withLines([aStatementLine('3.05', '999')])
        .build(),
    );

    const statements = await storedStatements();
    expect(statements.map((row) => [row.version, row.isCurrent, row.receivedAt])).toEqual([
      [1, false, '2026-08-01'],
      [2, true, '2026-09-01'],
    ]);
    expect((await storedLinesOfVersion(1)).map((line) => line.value)).toEqual(['3805395000']);
    expect((await storedLinesOfVersion(2)).map((line) => line.value)).toEqual(['999']);
  });

  it('STM-05 does not erase stored lines or shares when an older version arrives empty', async () => {
    await importVersions(
      aFinancialStatement()
        .withVersion(1)
        .withLines([aStatementLine()])
        .withShareCount('100')
        .build(),
    );
    await importVersions(aFinancialStatement().withVersion(2).build());

    await importVersions(aFinancialStatement().withVersion(1).build());

    const statements = await storedStatements();
    expect(statements.map((row) => [row.version, row.isCurrent])).toEqual([
      [1, false],
      [2, true],
    ]);
    expect(await storedLinesOfVersion(1)).toHaveLength(1);
    expect(await prisma.shareCount.count({ where: { version: 1 } })).toBe(1);
  });

  it('writes more lines than one batch holds without duplicating on a repeat', async () => {
    const lines = Array.from({ length: 1_203 }, (_, index) =>
      aStatementLine(`9.${String(index)}`, String(index)),
    );
    const statement = aFinancialStatement().withLines(lines).build();

    await importVersions(statement);
    await importVersions(statement);

    expect(await prisma.statementLine.count()).toBe(1_203);
  });

  it('finds only the versions of the requested document, without lines', async () => {
    await importVersions(
      aFinancialStatement().withVersion(1).withLines([aStatementLine()]).build(),
      aFinancialStatement().withVersion(2).build(),
      aFinancialStatement().withVersion(5).withType('ANNUAL').build(),
    );

    const found = await repository.findVersionsOfDocuments([WEG_DOCUMENT]);

    expect(found.map((statement) => statement.version).sort()).toEqual([1, 2]);
    expect(found.every((statement) => statement.lines.length === 0)).toBe(true);
    expect(found.find((statement) => statement.version === 2)?.isCurrent).toBe(true);
  });

  it('joins the transaction of the unit of work, so a rejected import writes nothing', async () => {
    const unitOfWork = new PrismaUnitOfWork(prisma);

    const result = await unitOfWork.run(async () => {
      await importVersions(aFinancialStatement().withLines([aStatementLine()]).build());
      return err(new RejectedWriteError());
    });

    expect(result.ok).toBe(false);
    expect(await prisma.financialStatement.count()).toBe(0);
    expect(await prisma.statementLine.count()).toBe(0);
  });
});
