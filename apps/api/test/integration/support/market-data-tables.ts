import type { PrismaService } from '../../../src/shared/infrastructure/prisma/prisma.service.js';

export const BUSINESS_TABLES = [
  'market_data_company',
  'market_data_ticker_listing',
  'market_data_financial_statement',
  'market_data_statement_line',
  'market_data_share_count',
  'market_data_daily_quote',
  'market_data_benchmark_point',
  'market_data_sector_classification',
] as const;

const OPERATIONAL_TABLES = [
  'market_data_data_import',
  'market_data_import_run',
  'market_data_download_validator',
  'market_data_upload_preview',
] as const;

// As linhas antes do cabeçalho: a chave estrangeira não deixa apagar o snapshot primeiro.
const SCREENING_TABLES = [
  'screening_parameters',
  'screening_ranked_company',
  'screening_ranking_snapshot',
] as const;

const PORTFOLIO_TABLES = [
  'portfolio_recommendation_item',
  'portfolio_tranche',
  'portfolio_position',
  'portfolio_deviation',
  'portfolio_plan',
] as const;

export type TableDump = Readonly<Record<string, readonly unknown[]>>;

/** REL-03 e UPL-11: conteúdo completo das tabelas de negócio; a linha serializada dá a ordem. */
export async function dumpBusinessTables(prisma: PrismaService): Promise<TableDump> {
  const dump: Record<string, readonly unknown[]> = {};
  for (const table of BUSINESS_TABLES) {
    const rows = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(`SELECT * FROM ${table}`);
    dump[table] = rows.map((row) => JSON.stringify(row)).sort();
  }
  return dump;
}

/** O banco é migrado uma vez por arquivo de teste; cada teste começa com as tabelas vazias. */
export async function clearMarketDataTables(prisma: PrismaService): Promise<void> {
  for (const table of [
    ...BUSINESS_TABLES,
    ...OPERATIONAL_TABLES,
    ...SCREENING_TABLES,
    ...PORTFOLIO_TABLES,
  ]) {
    await prisma.$executeRawUnsafe(`DELETE FROM ${table}`);
  }
}
