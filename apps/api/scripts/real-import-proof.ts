import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

import { Cnpj } from '@mf/shared-kernel';

import type {
  ImportEndLogEntry,
  ImportLogEntry,
  ImportLogger,
  ImportRunCrashEntry,
  ScheduledUpdateSkipEntry,
} from '../src/modules/market-data/application/ports/import-logger.port.js';
import { ImportFileUseCase } from '../src/modules/market-data/application/use-cases/import-file/import-file.use-case.js';
import { createImportPipelines } from '../src/modules/market-data/application/use-cases/import-file/import-pipeline.js';
import { ProcessImportRunUseCase } from '../src/modules/market-data/application/use-cases/process-import-run/process-import-run.use-case.js';
import { ALL_UPDATE_SOURCE_GROUPS } from '../src/modules/market-data/application/use-cases/start-import-run/import-run-task.js';
import { StartImportRunUseCase } from '../src/modules/market-data/application/use-cases/start-import-run/start-import-run.use-case.js';
import type { ImportRun } from '../src/modules/market-data/domain/model/import-run.aggregate.js';
import { PreviewFileStore } from '../src/modules/market-data/infrastructure/adapters/preview-file-store.adapter.js';
import { Sha256FileHasher } from '../src/modules/market-data/infrastructure/adapters/sha256-file-hasher.adapter.js';
import { UuidIdGenerator } from '../src/modules/market-data/infrastructure/adapters/uuid-id-generator.adapter.js';
import { CotahistParser } from '../src/modules/market-data/infrastructure/gateways/b3/cotahist.parser.js';
import { IbovespaParser } from '../src/modules/market-data/infrastructure/gateways/b3/ibovespa.parser.js';
import { SectorClassificationParser } from '../src/modules/market-data/infrastructure/gateways/b3/sector-classification.parser.js';
import { SgsCdiTranslator } from '../src/modules/market-data/infrastructure/gateways/bcb/sgs-cdi.translator.js';
import { CvmCompanyParser } from '../src/modules/market-data/infrastructure/gateways/cvm/cvm-company.parser.js';
import { CvmStatementParser } from '../src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.js';
import { FcaTickerParser } from '../src/modules/market-data/infrastructure/gateways/cvm/fca-ticker.parser.js';
import { OfficialSourceFileProvider } from '../src/modules/market-data/infrastructure/gateways/source-file.provider.js';
import { PrismaDataImportRepository } from '../src/modules/market-data/infrastructure/persistence/prisma-data-import.repository.js';
import { PrismaDownloadValidatorRepository } from '../src/modules/market-data/infrastructure/persistence/prisma-download-validator.repository.js';
import { PrismaFinancialStatementRepository } from '../src/modules/market-data/infrastructure/persistence/prisma-financial-statement.repository.js';
import { PrismaImportRunRepository } from '../src/modules/market-data/infrastructure/persistence/prisma-import-run.repository.js';
import { PrismaMarketRecordsRepository } from '../src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.js';
import { PrismaUploadPreviewRepository } from '../src/modules/market-data/infrastructure/persistence/prisma-upload-preview.repository.js';
import { SystemClock } from '../src/shared/infrastructure/clock/system-clock.js';
import { FileStorage } from '../src/shared/infrastructure/files/file-storage.js';
import { HttpDownloader } from '../src/shared/infrastructure/http/http-downloader.js';
import { PrismaService } from '../src/shared/infrastructure/prisma/prisma.service.js';
import { PrismaUnitOfWork } from '../src/shared/infrastructure/prisma/transaction.js';

/**
 * Prova manual da E1 (END-02 e PERF-01), fora de `pnpm test`: é o único uso autorizado da rede.
 * Sempre sobre um banco e uma pasta temporários; nunca toca em `data/`.
 *
 *   full [--keep-itr <destino>]   atualização completa, valores do DoD e repetição idempotente
 *   import-itr <arquivo>          só a importação de um ITR, para medir tempo e memória
 */
const TABLES = [
  'market_data_company',
  'market_data_ticker_listing',
  'market_data_financial_statement',
  'market_data_statement_line',
  'market_data_share_count',
  'market_data_daily_quote',
  'market_data_benchmark_point',
  'market_data_sector_classification',
] as const;

const API_ROOT = resolve('.');
const WEG_CNPJ = '84.429.695/0001-11';
const run = promisify(execFile);

class ConsoleImportLogger implements ImportLogger {
  importStarted(entry: ImportLogEntry): void {
    console.log(`  início ${entry.file}`);
  }

  importEnded(entry: ImportEndLogEntry): void {
    const reason = entry.errorMessage ? ` - ${entry.errorMessage}` : '';
    console.log(
      `  fim    ${entry.file}: ${entry.result}, ${String(entry.recordCount)} registros, ` +
        `${String(entry.durationMs)} ms${reason}`,
    );
  }

  importRunCrashed(entry: ImportRunCrashEntry): void {
    console.error(`  abortada ${entry.runId}: ${entry.reason}`);
  }

  scheduledUpdateSkipped(entry: ScheduledUpdateSkipEntry): void {
    console.log(`  ignorada ${entry.update}: ${entry.reason}`);
  }
}

interface Proof {
  readonly directory: string;
  readonly prisma: PrismaService;
  readonly importFile: ImportFileUseCase;
  readonly clock: SystemClock;
}

async function openProof(): Promise<Proof> {
  const directory = await mkdtemp(join(tmpdir(), 'mf-real-proof-'));
  const databaseUrl = `file:${join(directory, 'app.db')}`;
  await run(join(API_ROOT, 'node_modules/.bin/prisma'), ['migrate', 'deploy'], {
    cwd: API_ROOT,
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
  const prisma = new PrismaService(databaseUrl);
  await prisma.onModuleInit();
  const clock = new SystemClock();
  const importFile = new ImportFileUseCase({
    pipelines: createImportPipelines(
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
    ),
    imports: new PrismaDataImportRepository(prisma),
    hasher: new Sha256FileHasher(),
    ids: new UuidIdGenerator(),
    unitOfWork: new PrismaUnitOfWork(prisma),
    clock,
    logger: new ConsoleImportLogger(),
  });
  return { directory, prisma, importFile, clock };
}

async function closeProof({ directory, prisma }: Proof): Promise<void> {
  await prisma.onModuleDestroy();
  await rm(directory, { recursive: true, force: true });
}

async function updateAll({ directory, prisma, importFile, clock }: Proof): Promise<ImportRun> {
  const packageJson = JSON.parse(readFileSync(join(API_ROOT, 'package.json'), 'utf8')) as {
    readonly version: string;
  };
  const rawDirectory = join(directory, 'raw');
  const runs = new PrismaImportRunRepository(prisma);
  const previews = new PrismaUploadPreviewRepository(prisma);
  const started = await new StartImportRunUseCase({
    runs,
    previews,
    ids: new UuidIdGenerator(),
    unitOfWork: new PrismaUnitOfWork(prisma),
    clock,
  }).execute({ kind: 'update', groups: ALL_UPDATE_SOURCE_GROUPS });
  if (!started.ok) throw started.error;
  await new ProcessImportRunUseCase({
    runs,
    importFile,
    provider: new OfficialSourceFileProvider({
      downloader: new HttpDownloader({
        version: packageJson.version,
        directory: join(rawDirectory, 'downloads'),
      }),
      validators: new PrismaDownloadValidatorRepository(prisma),
    }),
    rawFiles: new FileStorage(rawDirectory),
    records: new PrismaMarketRecordsRepository(prisma),
    previews,
    uploadFiles: new PreviewFileStore(join(rawDirectory, 'previews')),
    clock,
  }).execute(started.value);
  const finished = await runs.findById(started.value.runId);
  if (!finished) throw new Error('execução não gravada');
  return finished;
}

function printRun(title: string, finished: ImportRun, startedAt: number): void {
  const seconds = ((Date.now() - startedAt) / 1000).toFixed(0);
  console.log(`\n${title}: ${finished.status} em ${seconds} s`);
  for (const source of finished.sources) {
    const message = source.message ? ` - ${source.message}` : '';
    console.log(`  ${source.source}: ${source.result}${message}`);
  }
}

async function countTables(prisma: PrismaService): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const table of TABLES) {
    const [row] = await prisma.$queryRawUnsafe<{ total: bigint | number }[]>(
      `SELECT COUNT(*) AS total FROM ${table}`,
    );
    counts[table] = Number(row?.total ?? 0);
  }
  return counts;
}

function check(label: string, actual: unknown, expected: unknown): boolean {
  const passed = actual === expected;
  console.log(
    `  ${passed ? 'OK' : 'FALHOU'} ${label}: ${String(actual)}` +
      (passed ? '' : ` (esperado ${String(expected)})`),
  );
  return passed;
}

async function checkDodValues(prisma: PrismaService): Promise<boolean> {
  console.log('\nValores do DoD');
  const quote = await prisma.dailyQuote.findUnique({
    where: { ticker_sessionDate: { ticker: 'WEGE3', sessionDate: '2026-10-27' } },
  });
  const cnpj = Cnpj.create(WEG_CNPJ);
  if (!cnpj.ok) throw cnpj.error;
  const ebit = await prisma.statementLine.findMany({
    where: {
      cnpj: cnpj.value.value,
      referenceDate: '2026-06-30',
      accountCode: '3.05',
      periodStart: '2026-01-01',
      periodEnd: '2026-06-30',
      scope: 'CONSOLIDATED',
      periodOrder: 'LATEST',
      statement: { isCurrent: true, type: 'QUARTERLY' },
    },
  });
  const listing = await prisma.tickerListing.findUnique({ where: { ticker: 'WEGE3' } });
  return [
    check('WEGE3 27/10/2026, fechamento', quote?.close, '46.16'),
    check('WEGE3 27/10/2026, volume', quote?.volume, '1003920441'),
    check('WEG 2T2026, linhas 3.05 consolidadas vigentes', ebit.length, 1),
    check('WEG 2T2026, conta 3.05', ebit[0]?.value, '3805395000'),
    check('WEGE3 no FCA, CNPJ', listing?.cnpj, cnpj.value.value),
  ].every(Boolean);
}

/** Na repetição, nada pode virar dado novo, salvo um pregão publicado entre as duas execuções. */
function isIdempotentResult(result: string): boolean {
  return result === 'NOT_MODIFIED' || result === 'SKIPPED';
}

async function fullProof(keepItrAt: string | undefined): Promise<boolean> {
  const proof = await openProof();
  try {
    const firstStart = Date.now();
    const first = await updateAll(proof);
    printRun('Primeira execução', first, firstStart);
    const hasNoFailure = first.sources.every(({ result }) => result !== 'FAILED');
    const countsAfterFirst = await countTables(proof.prisma);
    console.log('\nLinhas por tabela', countsAfterFirst);
    const hasDodValues = await checkDodValues(proof.prisma);
    if (keepItrAt) {
      await cp(join(proof.directory, 'raw', 'itr_cia_aberta_2026.zip'), keepItrAt);
    }

    const secondStart = Date.now();
    const second = await updateAll(proof);
    printRun('Repetição', second, secondStart);
    const countsAfterSecond = await countTables(proof.prisma);
    console.log('\nLinhas por tabela depois da repetição', countsAfterSecond);
    const isIdempotent =
      second.sources.every(({ result }) => isIdempotentResult(result)) &&
      JSON.stringify(countsAfterFirst) === JSON.stringify(countsAfterSecond);
    console.log(`\nIdempotente: ${String(isIdempotent)}`);
    return hasNoFailure && hasDodValues && isIdempotent;
  } finally {
    await closeProof(proof);
  }
}

async function importItr(filePath: string): Promise<boolean> {
  const proof = await openProof();
  try {
    const startedAt = Date.now();
    const imported = await proof.importFile.execute({
      source: 'CVM_QUARTERLY',
      filePath,
      fileName: 'itr_cia_aberta_2026.zip',
    });
    console.log(`Importação: ${imported.ok ? imported.value.result : imported.error.message}`);
    console.log(`Duração: ${((Date.now() - startedAt) / 1000).toFixed(1)} s`);
    console.log('Linhas por tabela', await countTables(proof.prisma));
    return imported.ok;
  } finally {
    await closeProof(proof);
  }
}

const [mode, ...args] = process.argv.slice(2);
const hasPassed =
  mode === 'import-itr' && args[0]
    ? await importItr(resolve(args[0]))
    : await fullProof(args[0] === '--keep-itr' ? args[1] : undefined);
process.exitCode = hasPassed ? 0 : 1;
