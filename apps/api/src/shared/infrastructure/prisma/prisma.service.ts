import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import type { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

import { PrismaClient } from './generated/client.js';

/** `file:` relativo resolve a partir do diretório de trabalho, como faz o Prisma CLI. */
function toDatabasePath(databaseUrl: string): string {
  return resolve(databaseUrl.replace(/^file:/, ''));
}

export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly databasePath: string;

  constructor(databaseUrl: string) {
    const databasePath = toDatabasePath(databaseUrl);
    super({ adapter: new PrismaBetterSqlite3({ url: databasePath }) });
    this.databasePath = databasePath;
  }

  async onModuleInit(): Promise<void> {
    // Edge case da spec: o diretório de dados pode não existir na primeira execução.
    mkdirSync(dirname(this.databasePath), { recursive: true });
    await this.$connect();
    // DB-03: WAL deixa leituras concorrentes com a escrita da importação.
    await this.$queryRaw`PRAGMA journal_mode = WAL`;
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
