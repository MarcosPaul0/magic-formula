import { existsSync } from 'node:fs';
import { dirname } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import {
  createTestDatabase,
  createTestDatabaseLocation,
  migrateDatabase,
  type TestDatabase,
} from './support/create-test-app.js';

describe('DB-02 baseline migration', () => {
  let database: TestDatabase;
  let prisma: PrismaService | undefined;

  afterEach(async () => {
    await prisma?.onModuleDestroy();
    await database.cleanup();
  });

  it('creates app.db and records the baseline in _prisma_migrations', async () => {
    database = await createTestDatabaseLocation();

    await migrateDatabase(database.databaseUrl);

    expect(existsSync(database.databasePath)).toBe(true);
    prisma = new PrismaService(database.databaseUrl);
    const rows = await prisma.$queryRaw<{ migration_name: string; finished_at: unknown }[]>`
      SELECT migration_name, finished_at FROM _prisma_migrations ORDER BY migration_name`;
    expect(rows[0]?.migration_name).toBe('00000000000000_baseline');
    expect(rows.every((row) => row.finished_at !== null)).toBe(true);
  });
});

describe('DB-03 SQLite journal mode', () => {
  let database: TestDatabase;
  let prisma: PrismaService;

  afterEach(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  it('runs in WAL mode once the API opens the database', async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);

    await prisma.onModuleInit();

    const rows = await prisma.$queryRaw<{ journal_mode: string }[]>`PRAGMA journal_mode`;
    expect(rows[0]?.journal_mode).toBe('wal');
  });
});

describe('DB-02 data directory edge case', () => {
  let database: TestDatabase;
  let prisma: PrismaService | undefined;

  afterEach(async () => {
    await prisma?.onModuleDestroy();
    await database.cleanup();
  });

  it('creates the data directory when the migration runs', async () => {
    database = await createTestDatabaseLocation();
    expect(existsSync(dirname(database.databasePath))).toBe(false);

    await migrateDatabase(database.databaseUrl);

    expect(existsSync(dirname(database.databasePath))).toBe(true);
  });

  it('creates the data directory when the API opens the database', async () => {
    database = await createTestDatabaseLocation();
    expect(existsSync(dirname(database.databasePath))).toBe(false);
    prisma = new PrismaService(database.databaseUrl);

    await prisma.onModuleInit();

    expect(existsSync(database.databasePath)).toBe(true);
  });
});
