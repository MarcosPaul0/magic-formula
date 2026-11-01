import 'reflect-metadata';

import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { copyFile, mkdtemp, rm } from 'node:fs/promises';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import type {
  EligibleCompanyDto,
  ScreeningParametersResponse,
  UniverseMarkerDto,
  UniverseResponse,
} from '@mf/contracts';
import { Decimal } from '@mf/shared-kernel';

import { AppModule } from '../src/app.module.js';
import { parseEnv } from '../src/config/env.schema.js';
import { configureApp } from '../src/configure-app.js';
import {
  createImportPipelines,
  type ImportPipeline,
} from '../src/modules/market-data/application/use-cases/import-file/import-pipeline.js';
import { type CompanyFundamentals, MarketDataFacade } from '../src/modules/market-data/index.js';
import { CotahistParser } from '../src/modules/market-data/infrastructure/gateways/b3/cotahist.parser.js';
import { IbovespaParser } from '../src/modules/market-data/infrastructure/gateways/b3/ibovespa.parser.js';
import { SectorClassificationParser } from '../src/modules/market-data/infrastructure/gateways/b3/sector-classification.parser.js';
import { SgsCdiTranslator } from '../src/modules/market-data/infrastructure/gateways/bcb/sgs-cdi.translator.js';
import { CvmCompanyParser } from '../src/modules/market-data/infrastructure/gateways/cvm/cvm-company.parser.js';
import { CvmStatementParser } from '../src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.js';
import { FcaTickerParser } from '../src/modules/market-data/infrastructure/gateways/cvm/fca-ticker.parser.js';
import { PrismaFinancialStatementRepository } from '../src/modules/market-data/infrastructure/persistence/prisma-financial-statement.repository.js';
import { PrismaMarketRecordsRepository } from '../src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.js';
import { PrismaService } from '../src/shared/infrastructure/prisma/prisma.service.js';

/**
 * Prova manual da E2 (CHK-01 a CHK-03), fora de `pnpm test`. Roda a aplicação real sobre uma cópia
 * temporária de `data/app.db`, em que reimporta o cadastro e o FCA de `data/raw` (AD-009). `data/`
 * é só origem e nunca recebe escrita.
 *
 *   [--json <arquivo>]   grava a resposta da API e os fatos da facade, para a conferência (T36)
 */
const API_ROOT = resolve('.');
const REPO_ROOT = resolve(API_ROOT, '../..');
const SOURCE_DATABASE = join(REPO_ROOT, 'data/app.db');
const RAW_DIRECTORY = join(REPO_ROOT, 'data/raw');
const REPORT_PATH = join(REPO_ROOT, '.specs/features/e2-universo-indicadores/real-proof.md');
const MANUAL_SECTION_MARKER =
  '<!-- análise manual: a prova preserva o texto abaixo desta linha -->';

const AS_OF = '2026-10-30';
const RUN_COUNT = 3;
/** RNF-DES-01. */
const MAX_DURATION_MS = 5000;
const CHK_02_MIN_MARKET_CAP = decimal('100000000000');
const CSN_CNPJ = '33042730000104';
const FORBIDDEN_REASONS: readonly string[] = ['sem_ticker_acao', 'dados_incompletos'];
const INFERRED_MARKER: UniverseMarkerDto = 'quantidade_acoes_inferida';
const SUSPECT_MARKER: UniverseMarkerDto = 'quantidade_acoes_suspeita';

const run = promisify(execFile);

function decimal(value: string): Decimal {
  const parsed = Decimal.fromString(value);
  if (!parsed.ok) throw parsed.error;
  return parsed.value;
}

/** Só para exibir no relatório: as comparações da prova usam `Decimal`. */
function billions(value: string): string {
  return `R$ ${(Number(value) / 1e9).toFixed(2)} bi`;
}

interface OpenedApp {
  readonly app: INestApplication<Server>;
  readonly baseUrl: string;
}

async function openApp(directory: string): Promise<OpenedApp> {
  const databaseUrl = `file:${join(directory, 'app.db')}`;
  await copyFile(SOURCE_DATABASE, join(directory, 'app.db'));
  await run(join(API_ROOT, 'node_modules/.bin/prisma'), ['migrate', 'deploy'], {
    cwd: API_ROOT,
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
  const env = parseEnv({
    NODE_ENV: 'test',
    DATABASE_URL: databaseUrl,
    RAW_DATA_DIR: join(directory, 'raw'),
    LOG_LEVEL: 'silent',
    MARKET_DATA_SCHEDULE_ENABLED: 'false',
  });
  const app = await NestFactory.create<INestApplication<Server>>(AppModule.forRoot(env), {
    bufferLogs: true,
  });
  configureApp(app, env);
  await app.listen(0, '127.0.0.1');
  const { port } = app.getHttpServer().address() as AddressInfo;
  return { app, baseUrl: `http://127.0.0.1:${String(port)}/api/v1` };
}

/**
 * Direto na pipeline: o caso de uso pula o arquivo com o mesmo hash e a mesma versão do parser
 * (UNI-25), e a prova regrava o cadastro e o FCA seja qual for o histórico da cópia.
 */
async function reimport(pipeline: ImportPipeline, fileName: string): Promise<number> {
  const prepared = await pipeline.prepare(join(RAW_DIRECTORY, fileName));
  if (!prepared.ok) throw prepared.error;
  await prepared.value.write();
  return prepared.value.recordCount;
}

interface Reimported {
  readonly companies: number;
  readonly listings: number;
}

async function reimportRegistry(prisma: PrismaService): Promise<Reimported> {
  const pipelines = createImportPipelines(
    {
      companies: new CvmCompanyParser(),
      tickers: new FcaTickerParser(),
      statements: new CvmStatementParser(),
      quotes: new CotahistParser(),
      ibovespa: new IbovespaParser(),
      cdi: new SgsCdiTranslator(),
      sectors: new SectorClassificationParser(),
    },
    {
      statements: new PrismaFinancialStatementRepository(prisma),
      records: new PrismaMarketRecordsRepository(prisma),
    },
  );
  return {
    companies: await reimport(pipelines.CVM_COMPANIES, 'cad_cia_aberta.csv'),
    listings: await reimport(pipelines.CVM_TICKERS, 'fca_cia_aberta_2026.zip'),
  };
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} respondeu ${String(response.status)}`);
  return (await response.json()) as T;
}

async function timedUniverse(
  baseUrl: string,
): Promise<{ readonly durations: readonly number[]; readonly universe: UniverseResponse }> {
  const durations: number[] = [];
  let universe: UniverseResponse | undefined;
  for (let attempt = 0; attempt < RUN_COUNT; attempt += 1) {
    const startedAt = performance.now();
    universe = await getJson<UniverseResponse>(`${baseUrl}/universe?asOf=${AS_OF}`);
    durations.push(Math.round(performance.now() - startedAt));
  }
  if (!universe) throw new Error('nenhuma leitura do universo');
  return { durations, universe };
}

interface Outcome {
  readonly label: string;
  readonly ticker: string;
  readonly status: string;
  readonly marketCap: string | undefined;
  readonly reasonEvidence: string;
}

function findCnpj(facts: readonly CompanyFundamentals[], ticker: string): string {
  const company = facts.find((item) => item.tickers.some((entry) => entry.ticker === ticker));
  if (!company) throw new Error(`nenhuma empresa com o ticker ${ticker}`);
  return company.cnpj;
}

function outcomeOf(universe: UniverseResponse, label: string, cnpj: string): Outcome {
  const eligible = universe.eligible.find((company) => company.cnpj === cnpj);
  if (eligible) {
    return {
      label,
      ticker: eligible.ticker,
      status: 'elegível',
      marketCap: eligible.marketCap,
      reasonEvidence: '',
    };
  }
  const excluded = universe.excluded.find((company) => company.cnpj === cnpj);
  if (!excluded) throw new Error(`${label} (${cnpj}) não está na resposta`);
  return {
    label,
    ticker: excluded.ticker ?? '-',
    status: excluded.reasonCode,
    marketCap: excluded.evidence.find((item) => item.label === 'Valor de mercado')?.value,
    reasonEvidence: excluded.evidence.map((item) => `${item.label}: ${item.value}`).join('; '),
  };
}

function reasonCounts(universe: UniverseResponse): readonly (readonly [string, number])[] {
  const counts = new Map<string, number>();
  for (const { reasonCode } of universe.excluded) {
    counts.set(reasonCode, (counts.get(reasonCode) ?? 0) + 1);
  }
  return [...counts].sort(([left], [right]) => (left < right ? -1 : 1));
}

function outcomeRow(outcome: Outcome): string {
  const marketCap = outcome.marketCap ? billions(outcome.marketCap) : '-';
  return `| ${outcome.label} | ${outcome.ticker} | ${outcome.status} | ${marketCap} | ${outcome.reasonEvidence || '-'} |`;
}

function marketCapToEquity(company: EligibleCompanyDto, equity: string | undefined): string {
  if (equity === undefined) return 'sem PL';
  return (Number(company.marketCap) / Number(equity)).toFixed(3);
}

function markedRows(
  { universe, facts }: Pick<ProofResult, 'universe' | 'facts'>,
  marker: UniverseMarkerDto,
): string[] {
  return universe.eligible
    .filter((company) => company.markers.includes(marker))
    .map((company) => {
      const equity = facts.find((item) => item.cnpj === company.cnpj)?.statement?.figures.equity;
      return `| ${company.ticker} | ${company.name} | ${billions(company.marketCap)} | ${marketCapToEquity(company, equity)} |`;
    });
}

interface ProofResult {
  readonly reimported: Reimported;
  readonly universe: UniverseResponse;
  readonly facts: readonly CompanyFundamentals[];
  readonly durations: readonly number[];
  readonly bigCompanies: readonly Outcome[];
  readonly watchedCompanies: readonly Outcome[];
  readonly hasBigMarketCaps: boolean;
  readonly hasWatchedOutcomes: boolean;
  readonly isWithinTimeLimit: boolean;
}

function evaluate(
  reimported: Reimported,
  universe: UniverseResponse,
  facts: readonly CompanyFundamentals[],
  durations: readonly number[],
): ProofResult {
  const bigCompanies = [
    outcomeOf(universe, 'Ambev', findCnpj(facts, 'ABEV3')),
    outcomeOf(universe, 'Vale', findCnpj(facts, 'VALE3')),
  ];
  const watchedCompanies = [
    outcomeOf(universe, 'CSN', CSN_CNPJ),
    outcomeOf(universe, 'Klabin', findCnpj(facts, 'KLBN11')),
  ];
  return {
    reimported,
    universe,
    facts,
    durations,
    bigCompanies,
    watchedCompanies,
    hasBigMarketCaps: bigCompanies.every(
      ({ marketCap }) =>
        marketCap !== undefined && decimal(marketCap).compareTo(CHK_02_MIN_MARKET_CAP) > 0,
    ),
    hasWatchedOutcomes: watchedCompanies.every(({ status }) => !FORBIDDEN_REASONS.includes(status)),
    isWithinTimeLimit: durations.every((duration) => duration < MAX_DURATION_MS),
  };
}

function verdict(hasPassed: boolean): string {
  return hasPassed ? 'PASSOU' : 'FALHOU';
}

function generatedReport(result: ProofResult): string {
  const { universe, durations } = result;
  const inferred = markedRows(result, INFERRED_MARKER);
  const suspect = markedRows(result, SUSPECT_MARKER);
  return [
    '# Prova com dados reais da E2 (T34)',
    '',
    `Gerada por \`pnpm --filter api proof:universe\` sobre uma cópia temporária de \`data/app.db\`, apagada ao final. \`data/\` não foi alterada. Na cópia, o cadastro (${String(result.reimported.companies)} empresas) e o FCA (${String(result.reimported.listings)} tickers) de \`data/raw\` são reimportados (AD-009). Data-base ${AS_OF}, parâmetros padrão, leitura por \`GET /api/v1/universe\`.`,
    '',
    `## CHK-01: elegíveis e excluídas`,
    '',
    `Elegíveis: **${String(universe.totals.eligible)}**. Excluídas: **${String(universe.totals.excluded)}**.`,
    '',
    '| Motivo | Empresas |',
    '|---|---|',
    ...reasonCounts(universe).map(([reason, count]) => `| \`${reason}\` | ${String(count)} |`),
    '',
    `## CHK-02: ${verdict(result.hasBigMarketCaps && result.hasWatchedOutcomes)}`,
    '',
    '| Empresa | Ticker | Desfecho | Valor de mercado | Evidência da exclusão |',
    '|---|---|---|---|---|',
    ...[...result.bigCompanies, ...result.watchedCompanies].map(outcomeRow),
    '',
    `## CHK-03: ${verdict(result.isWithinTimeLimit)}`,
    '',
    `Tempo de ${String(RUN_COUNT)} leituras seguidas pelo endpoint, em ms: ${durations.join(', ')}. Limite da RNF-DES-01: ${String(MAX_DURATION_MS)} ms.`,
    '',
    `## Elegíveis com \`${INFERRED_MARKER}\`: ${String(inferred.length)}`,
    '',
    '| Ticker | Empresa | Valor de mercado | VM/PL |',
    '|---|---|---|---|',
    ...inferred,
    '',
    `## Elegíveis com \`${SUSPECT_MARKER}\`: ${String(suspect.length)}`,
    '',
    '| Ticker | Empresa | Valor de mercado | VM/PL |',
    '|---|---|---|---|',
    ...suspect,
    '',
  ].join('\n');
}

function preservedManualSection(): string {
  try {
    const previous = readFileSync(REPORT_PATH, 'utf8');
    const start = previous.indexOf(MANUAL_SECTION_MARKER);
    return start === -1 ? `${MANUAL_SECTION_MARKER}\n` : previous.slice(start);
  } catch {
    // Primeira execução: o relatório ainda não existe.
    return `${MANUAL_SECTION_MARKER}\n`;
  }
}

async function main(jsonPath: string | undefined): Promise<boolean> {
  const directory = await mkdtemp(join(tmpdir(), 'mf-universe-proof-'));
  try {
    const { app, baseUrl } = await openApp(directory);
    try {
      const reimported = await reimportRegistry(app.get(PrismaService, { strict: false }));
      const { values } = await getJson<ScreeningParametersResponse>(
        `${baseUrl}/screening-parameters`,
      );
      const { durations, universe } = await timedUniverse(baseUrl);
      const facts = await app.get(MarketDataFacade, { strict: false }).fundamentalsAsOf({
        asOf: AS_OF,
        liquidityWindowSessions: values.liquidityWindowSessions,
        lookbackSessions: values.maxSessionsWithoutTrade + 1,
        maxSessionsWithoutTrade: values.maxSessionsWithoutTrade,
      });
      const result = evaluate(reimported, universe, facts, durations);
      writeFileSync(REPORT_PATH, `${generatedReport(result)}\n${preservedManualSection()}`);
      if (jsonPath) writeFileSync(jsonPath, JSON.stringify({ universe, facts }));
      console.log(generatedReport(result));
      return result.hasBigMarketCaps && result.hasWatchedOutcomes && result.isWithinTimeLimit;
    } finally {
      await app.close();
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

const [flag, jsonArgument] = process.argv.slice(2);
process.exitCode = (await main(flag === '--json' ? jsonArgument : undefined)) ? 0 : 1;
