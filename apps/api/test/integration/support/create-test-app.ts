import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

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
