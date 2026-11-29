import 'reflect-metadata';

import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { copyFile, mkdtemp, rm } from 'node:fs/promises';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { type RankingSnapshotDto, RankingSnapshotSchema } from '@mf/contracts';

import { AppModule } from '../src/app.module.js';
import { parseEnv } from '../src/config/env.schema.js';
import { configureApp } from '../src/configure-app.js';
import {
  createImportPipelines,
  type ImportPipeline,
} from '../src/modules/market-data/application/use-cases/import-file/import-pipeline.js';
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
 * Prova manual da E3 (PER-01), fora de `pnpm test`. Roda a aplicação real sobre uma cópia
 * temporária de `data/app.db`, reimporta o cadastro e o FCA de `data/raw` como a prova da E2
 * (AD-009) e chama `POST /api/v1/ranking-snapshots` duas vezes. `data/` é só origem e nunca recebe
 * escrita. Sai com código 1 se um POST passa de 5 s ou se o segundo não reaproveita o primeiro.
 */
const API_ROOT = resolve('.');
const REPO_ROOT = resolve(API_ROOT, '../..');
const SOURCE_DATABASE = join(REPO_ROOT, 'data/app.db');
const RAW_DIRECTORY = join(REPO_ROOT, 'data/raw');
const REPORT_PATH = join(REPO_ROOT, '.specs/features/e3-ranking/real-proof.md');

const AS_OF = '2026-10-30';
/** RNF-DES-01. */
const MAX_DURATION_MS = 5000;
const TOP_RANKED_SIZE = 30;

const run = promisify(execFile);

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

/** Direto na pipeline, como na prova da E2: regrava o arquivo seja qual for o histórico da cópia. */
async function reimport(pipeline: ImportPipeline, fileName: string): Promise<number> {
  const prepared = await pipeline.prepare(join(RAW_DIRECTORY, fileName));
  if (!prepared.ok) throw prepared.error;
  await prepared.value.write();
  return prepared.value.recordCount;
}

async function reimportRegistry(prisma: PrismaService): Promise<void> {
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
  await reimport(pipelines.CVM_COMPANIES, 'cad_cia_aberta.csv');
  await reimport(pipelines.CVM_TICKERS, 'fca_cia_aberta_2026.zip');
}

interface TimedCalculation {
  readonly status: number;
  readonly durationMs: number;
  readonly snapshot: RankingSnapshotDto;
}

/** PER-01: medido do pedido à resposta, com o corpo inteiro lido. */
async function timedCalculation(baseUrl: string): Promise<TimedCalculation> {
  const startedAt = performance.now();
  const response = await fetch(`${baseUrl}/ranking-snapshots`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ asOf: AS_OF }),
  });
  const body: unknown = await response.json();
  const durationMs = Math.round(performance.now() - startedAt);
  if (!response.ok)
    throw new Error(`POST respondeu ${String(response.status)}: ${JSON.stringify(body)}`);
  return { status: response.status, durationMs, snapshot: RankingSnapshotSchema.parse(body) };
}

/** Só para exibir no relatório: o ranking foi calculado com `Decimal`. */
function percent(value: string): string {
  return `${(Number(value) * 100).toFixed(2)}%`;
}

function topRankedRows(snapshot: RankingSnapshotDto): string[] {
  return snapshot.companies
    .filter((company) => company.isTopRanked)
    .slice(0, TOP_RANKED_SIZE)
    .map(
      (company) =>
        `| ${String(company.finalPosition)} | ${company.ticker} | ${company.name} | ${percent(company.returnOnCapital)} | ${percent(company.earningsYield)} | ${String(company.combinedRank)} | ${company.markers.join(', ') || '-'} |`,
    );
}

interface ProofResult {
  readonly first: TimedCalculation;
  readonly second: TimedCalculation;
  readonly isWithinTimeLimit: boolean;
  readonly isReused: boolean;
}

function evaluate(first: TimedCalculation, second: TimedCalculation): ProofResult {
  return {
    first,
    second,
    isWithinTimeLimit: [first, second].every(({ durationMs }) => durationMs <= MAX_DURATION_MS),
    isReused:
      second.status === 200 &&
      second.snapshot.id === first.snapshot.id &&
      second.snapshot.contentHash === first.snapshot.contentHash,
  };
}

function verdict(hasPassed: boolean): string {
  return hasPassed ? 'PASSOU' : 'FALHOU';
}

function report(result: ProofResult): string {
  const { first, second } = result;
  const negativeEbit = first.snapshot.companies.filter(({ markers }) =>
    markers.includes('ebit_negativo'),
  ).length;
  return [
    '# Prova com dados reais da E3 (T29)',
    '',
    `Gerada por \`pnpm --filter api proof:ranking\` sobre uma cópia temporária de \`data/app.db\`, apagada ao final. \`data/\` não foi alterada. Na cópia, o cadastro e o FCA de \`data/raw\` são reimportados como na prova da E2 (AD-009). Data-base ${AS_OF}, parâmetros padrão, cálculo por \`POST /api/v1/ranking-snapshots\`.`,
    '',
    `## PER-01: ${verdict(result.isWithinTimeLimit && result.isReused)}`,
    '',
    '| Chamada | Status | Tempo (ms) | Snapshot | Hash de conteúdo |',
    '|---|---|---|---|---|',
    `| 1ª | ${String(first.status)} | ${String(first.durationMs)} | \`${first.snapshot.id}\` | \`${first.snapshot.contentHash}\` |`,
    `| 2ª | ${String(second.status)} | ${String(second.durationMs)} | \`${second.snapshot.id}\` | \`${second.snapshot.contentHash}\` |`,
    '',
    `Limite da RNF-DES-01: ${String(MAX_DURATION_MS)} ms por chamada. A 2ª chamada ${result.isReused ? 'reaproveitou' : 'não reaproveitou'} o snapshot da 1ª (SNP-05).`,
    '',
    `Tamanho do universo: **${String(first.snapshot.universeSize)}**. Linhas com \`ebit_negativo\`: ${String(negativeEbit)}. Versão do algoritmo: ${first.snapshot.algorithmVersion}.`,
    '',
    '## Top 30',
    '',
    '| Posição | Ticker | Empresa | ROC | EY | Pontuação | Marcações |',
    '|---|---|---|---|---|---|---|',
    ...topRankedRows(first.snapshot),
    '',
  ].join('\n');
}

async function main(): Promise<boolean> {
  const directory = await mkdtemp(join(tmpdir(), 'mf-ranking-proof-'));
  try {
    const { app, baseUrl } = await openApp(directory);
    try {
      await reimportRegistry(app.get(PrismaService, { strict: false }));
      const first = await timedCalculation(baseUrl);
      const second = await timedCalculation(baseUrl);
      const result = evaluate(first, second);
      const text = report(result);
      writeFileSync(REPORT_PATH, text);
      console.log(text);
      return result.isWithinTimeLimit && result.isReused;
    } finally {
      await app.close();
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

process.exitCode = (await main()) ? 0 : 1;
