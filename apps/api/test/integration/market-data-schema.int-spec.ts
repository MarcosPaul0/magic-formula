import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';

const PRISMA_ROOT = fileURLToPath(new URL('../../prisma', import.meta.url));

/** Tabelas do design, cada uma com as colunas da sua chave natural. */
const PRIMARY_KEYS: Readonly<Record<string, readonly string[]>> = {
  market_data_company: ['cnpj'],
  market_data_ticker_listing: ['ticker'],
  market_data_financial_statement: ['cnpj', 'reference_date', 'version', 'type'],
  market_data_statement_line: [
    'cnpj',
    'reference_date',
    'version',
    'type',
    'scope',
    'account_code',
    'period_order',
    'period_start',
    'period_end',
  ],
  market_data_share_count: ['cnpj', 'reference_date', 'version', 'type'],
  market_data_daily_quote: ['ticker', 'session_date'],
  market_data_benchmark_point: ['benchmark', 'point_date'],
  market_data_sector_classification: ['issuer_code'],
  market_data_data_import: ['id'],
  market_data_import_run: ['id'],
  market_data_import_run_source: ['id'],
  market_data_download_validator: ['url'],
  market_data_upload_preview: ['id'],
  market_data_b3_holiday: ['date'],
};

/** Tabelas de outros contextos, que continuam dentro da lista exata do banco. */
const OTHER_CONTEXT_TABLES = [
  'screening_parameters',
  'screening_ranking_snapshot',
  'screening_ranked_company',
  'portfolio_plan',
  'portfolio_tranche',
  'portfolio_recommendation_item',
  'portfolio_position',
  'portfolio_deviation',
];

const BUSINESS_TABLES = [
  'market_data_company',
  'market_data_ticker_listing',
  'market_data_financial_statement',
  'market_data_statement_line',
  'market_data_share_count',
  'market_data_daily_quote',
  'market_data_benchmark_point',
  'market_data_sector_classification',
];

const TEXT_COLUMNS: Readonly<Record<string, readonly string[]>> = {
  market_data_statement_line: ['value'],
  market_data_daily_quote: ['close', 'volume', 'quantity'],
  market_data_benchmark_point: ['value', 'point_date'],
  market_data_financial_statement: ['reference_date', 'received_at'],
};

interface ColumnInfo {
  readonly name: string;
  readonly type: string;
  readonly pk: bigint | number;
}

const STATEMENT_KEY = {
  cnpj: '84429695000111',
  referenceDate: '2026-06-30',
  version: 1,
  type: 'QUARTERLY',
};

describe('END-06 market-data migration', () => {
  let database: TestDatabase;
  let prisma: PrismaService;

  const columnsOf = (table: string) =>
    prisma.$queryRawUnsafe<ColumnInfo[]>(`PRAGMA table_info(${table})`);

  beforeEach(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
  });

  afterEach(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  it('creates exactly the tables of the design through a versioned migration', async () => {
    const tables = await prisma.$queryRaw<{ name: string }[]>`
      SELECT name FROM sqlite_master
      WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> '_prisma_migrations'`;
    const migrations = await prisma.$queryRaw<{ migration_name: string }[]>`
      SELECT migration_name FROM _prisma_migrations`;

    expect(tables.map((table) => table.name).sort()).toEqual(
      [...Object.keys(PRIMARY_KEYS), ...OTHER_CONTEXT_TABLES].sort(),
    );
    const createdByMigration = readdirSync(join(PRISMA_ROOT, 'migrations')).find((name) =>
      name.endsWith('_market_data_schema'),
    );
    expect(migrations.map((row) => row.migration_name)).toContain(createdByMigration);
  });

  it('declares every model in the market-data schema file, mapped with the prefix', () => {
    const schema = readFileSync(join(PRISMA_ROOT, 'schema/market-data.prisma'), 'utf8');
    const mapped = [...schema.matchAll(/@@map\("([^"]+)"\)/g)].map((match) => match[1]);

    expect([...schema.matchAll(/^model /gm)]).toHaveLength(mapped.length);
    expect(mapped.slice().sort()).toEqual(Object.keys(PRIMARY_KEYS).sort());
  });

  it.each(Object.entries(PRIMARY_KEYS))('gives %s its natural key', async (table, key) => {
    const columns = await columnsOf(table);
    const primaryKey = columns
      .filter((column) => Number(column.pk) > 0)
      .sort((left, right) => Number(left.pk) - Number(right.pk))
      .map((column) => column.name);

    expect(primaryKey).toEqual(key);
  });

  it.each(Object.entries(TEXT_COLUMNS))(
    'stores decimals and business dates of %s as TEXT',
    async (table, expected) => {
      const columns = await columnsOf(table);

      for (const name of expected) {
        expect(columns.find((column) => column.name === name)?.type).toBe('TEXT');
      }
    },
  );

  it.each(BUSINESS_TABLES)(
    'keeps %s free of timestamps, so reimports compare equal',
    async (table) => {
      const columns = await columnsOf(table);

      expect(columns.filter((column) => column.type === 'DATETIME')).toEqual([]);
      expect(
        columns.filter((column) => /_at$/.test(column.name) && column.name !== 'received_at'),
      ).toEqual([]);
    },
  );

  it('stores a statement with its line and share count through the generated client', async () => {
    await prisma.financialStatement.create({
      data: {
        ...STATEMENT_KEY,
        receivedAt: '2026-07-22',
        link: 'link',
        isCurrent: true,
        cvmCode: '005410',
        lines: {
          create: {
            scope: 'CONSOLIDATED',
            accountCode: '3.05',
            periodOrder: 'ÚLTIMO',
            periodStart: '2026-01-01',
            periodEnd: '2026-06-30',
            description: 'Resultado Antes do Resultado Financeiro e dos Tributos',
            value: '3805395000',
          },
        },
        shareCount: {
          create: {
            commonPaidIn: '4197317998',
            preferredPaidIn: '0',
            commonTreasury: '1488307',
            preferredTreasury: '0',
          },
        },
      },
    });

    const lines = await prisma.statementLine.findMany();
    const shares = await prisma.shareCount.findMany();

    expect(lines).toHaveLength(1);
    expect(lines[0]?.value).toBe('3805395000');
    expect(shares[0]?.commonPaidIn).toBe('4197317998');
  });

  it('refuses a statement line without its document, which would have no receivedAt', async () => {
    const orphan = prisma.statementLine.create({
      data: {
        ...STATEMENT_KEY,
        scope: 'CONSOLIDATED',
        accountCode: '3.05',
        periodOrder: 'ÚLTIMO',
        periodStart: '2026-01-01',
        periodEnd: '2026-06-30',
        description: 'x',
        value: '1',
      },
    });

    await expect(orphan).rejects.toThrow();
    expect(await prisma.statementLine.count()).toBe(0);
  });

  it('refuses a second quote for the same ticker and session', async () => {
    const quote = {
      ticker: 'WEGE3',
      sessionDate: '2026-10-27',
      close: '46.16',
      volume: '1003920441',
      tradeCount: 1,
      quantity: '1',
      specification: 'ON NM',
      isin: 'BRWEGEACNOR0',
    };
    await prisma.dailyQuote.create({ data: quote });

    await expect(prisma.dailyQuote.create({ data: quote })).rejects.toThrow();

    expect(await prisma.dailyQuote.count()).toBe(1);
  });
});
