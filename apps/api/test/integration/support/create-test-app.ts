import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import type { INestApplication, Type } from '@nestjs/common';
import { AbstractLoader, ExpressLoader } from '@nestjs/serve-static';
import { Test } from '@nestjs/testing';

import { AppModule, type LogDestination } from '../../../src/app.module.js';
import { parseEnv, type RawEnv } from '../../../src/config/env.schema.js';
import { configureApp } from '../../../src/configure-app.js';

const run = promisify(execFile);

const API_ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const PRISMA_BIN = join(API_ROOT, 'node_modules', '.bin', 'prisma');

export interface TestDatabase {
  readonly directory: string;
  readonly databasePath: string;
  readonly databaseUrl: string;
  cleanup(): Promise<void>;
}

/** Diretório temporário cuja pasta `data/` ainda não existe; o banco fica em `data/app.db`. */
export async function createTestDatabaseLocation(): Promise<TestDatabase> {
  const directory = await mkdtemp(join(tmpdir(), 'mf-api-'));
  const databasePath = join(directory, 'data', 'app.db');
  return {
    directory,
    databasePath,
    databaseUrl: `file:${databasePath}`,
    cleanup: () => rm(directory, { recursive: true, force: true }),
  };
}

export async function migrateDatabase(databaseUrl: string): Promise<void> {
  await run(PRISMA_BIN, ['migrate', 'deploy'], {
    cwd: API_ROOT,
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
}

/** Banco SQLite temporário com todas as migrações aplicadas (`prisma migrate deploy`). */
export async function createTestDatabase(): Promise<TestDatabase> {
  const database = await createTestDatabaseLocation();
  await migrateDatabase(database.databaseUrl);
  return database;
}

export interface ProviderOverride {
  readonly provide: unknown;
  readonly useValue: unknown;
}

export interface TestAppOptions {
  /** Variáveis de ambiente cruas, validadas por `parseEnv` como no boot real. */
  readonly env?: RawEnv;
  /** Controllers só de teste, registrados ao lado do `AppModule`. */
  readonly controllers?: readonly Type[];
  readonly overrides?: readonly ProviderOverride[];
  /** Captura as linhas de log JSON em vez de escrevê-las no stdout. */
  readonly logDestination?: LogDestination;
  /** Banco já migrado, para simular um reinício; quem o criou é quem o apaga. */
  readonly database?: TestDatabase;
}

export interface TestApp {
  readonly app: INestApplication;
  /** URL real em que o app escuta (`http://127.0.0.1:<porta livre>`). */
  readonly baseUrl: string;
  readonly database: TestDatabase;
  close(): Promise<void>;
}

/** `AppModule` + `configureApp` reais sobre um SQLite temporário migrado. */
export async function createTestApp(options: TestAppOptions = {}): Promise<TestApp> {
  const database = options.database ?? (await createTestDatabase());
  const env = parseEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: database.databaseUrl,
    // Nenhum teste escreve na pasta `data/` do usuário.
    RAW_DATA_DIR: join(database.directory, 'raw'),
    // Nenhum teste dispara cron contra as fontes reais (END-01).
    MARKET_DATA_SCHEDULE_ENABLED: 'false',
    ...options.env,
  });
  let builder = Test.createTestingModule({
    imports: [
      AppModule.forRoot(
        env,
        options.logDestination ? { logDestination: options.logDestination } : {},
      ),
    ],
    controllers: [...(options.controllers ?? [])],
  });
  // Workaround: o TestingModule cria os providers antes do adapter HTTP existir, e o
  // @nestjs/serve-static escolheria o NoopLoader. No `NestFactory.create` do main.ts o adapter já
  // existe e o loader escolhido é este mesmo.
  builder = builder.overrideProvider(AbstractLoader).useValue(new ExpressLoader());
  for (const override of options.overrides ?? []) {
    builder = builder.overrideProvider(override.provide).useValue(override.useValue);
  }
  const moduleRef = await builder.compile();
  const app = configureApp(moduleRef.createNestApplication(), env);
  await app.listen(0, '127.0.0.1');
  return {
    app,
    baseUrl: await app.getUrl(),
    database,
    close: async () => {
      await app.close();
      if (!options.database) await database.cleanup();
    },
  };
}
