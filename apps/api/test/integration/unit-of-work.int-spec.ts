import { setTimeout as sleep } from 'node:timers/promises';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { DomainError, err, ok } from '@mf/shared-kernel';

import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { PrismaUnitOfWork } from '../../src/shared/infrastructure/prisma/transaction.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';

class ScratchRejectedError extends DomainError {
  constructor() {
    super('SCRATCH_REJECTED', 'Registro de teste rejeitado.');
  }
}

describe('Unit of work', () => {
  let database: TestDatabase;
  let prisma: PrismaService;
  let unitOfWork: PrismaUnitOfWork;

  const insertThroughCurrentClient = (name: string) =>
    prisma.client().$executeRaw`INSERT INTO scratch (name) VALUES (${name})`;

  const countThroughCurrentClient = async () => {
    const rows = await prisma.client().$queryRaw<{ total: bigint | number }[]>`
      SELECT COUNT(*) AS total FROM scratch`;
    return Number(rows[0]?.total);
  };

  const countThroughBaseClient = async () => {
    const rows = await prisma.$queryRaw<{ total: bigint | number }[]>`
      SELECT COUNT(*) AS total FROM scratch`;
    return Number(rows[0]?.total);
  };

  beforeEach(async () => {
    database = await createTestDatabase();
    prisma = new PrismaService(database.databaseUrl);
    await prisma.onModuleInit();
    await prisma.$executeRawUnsafe(
      'CREATE TABLE scratch (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL)',
    );
    unitOfWork = new PrismaUnitOfWork(prisma);
  });

  afterEach(async () => {
    await prisma.onModuleDestroy();
    await database.cleanup();
  });

  describe('API-07 commit', () => {
    it('commits the writes when the work resolves to Ok', async () => {
      const result = await unitOfWork.run(async () => {
        await insertThroughCurrentClient('a');
        await insertThroughCurrentClient('b');
        return ok('saved');
      });

      expect(result).toEqual(ok('saved'));
      expect(await countThroughBaseClient()).toBe(2);
    });
  });

  describe('API-08 rollback', () => {
    it('rolls back the writes and rethrows when the work throws', async () => {
      const failure = new Error('falha inesperada');

      const running = unitOfWork.run(async () => {
        await insertThroughCurrentClient('a');
        throw failure;
      });

      await expect(running).rejects.toBe(failure);
      expect(await countThroughBaseClient()).toBe(0);
    });

    it('rolls back the writes and returns the Err when the work resolves to Err', async () => {
      const rejection = err(new ScratchRejectedError());
      let countSeenInsideTransaction = -1;

      const result = await unitOfWork.run(async () => {
        await insertThroughCurrentClient('a');
        countSeenInsideTransaction = await countThroughCurrentClient();
        return rejection;
      });

      expect(result).toBe(rejection);
      expect(countSeenInsideTransaction).toBe(1);
      expect(await countThroughBaseClient()).toBe(0);
    });
  });

  describe('long writes of an annual import', () => {
    it('commits a work that outlasts the 5 s default transaction timeout of Prisma', async () => {
      const result = await unitOfWork.run(async () => {
        await insertThroughCurrentClient('a');
        await sleep(5_500);
        await insertThroughCurrentClient('b');
        return ok('saved');
      });

      expect(result).toEqual(ok('saved'));
      expect(await countThroughBaseClient()).toBe(2);
    });

    it('queues a transaction behind one that outlasts the 2 s default maxWait of Prisma', async () => {
      const first = unitOfWork.run(async () => {
        await insertThroughCurrentClient('a');
        await sleep(2_500);
        return ok('first');
      });
      await sleep(50);

      const second = await unitOfWork.run(async () => {
        await insertThroughCurrentClient('b');
        return ok('second');
      });

      expect(second).toEqual(ok('second'));
      expect(await first).toEqual(ok('first'));
      expect(await countThroughBaseClient()).toBe(2);
    });
  });
});
