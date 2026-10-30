import type { UnitOfWork } from '@mf/shared-kernel';

import type { PrismaService } from './prisma.service.js';

/** Lançado dentro do `$transaction` só para o Prisma desfazer as escritas de um `Err`. */
class RollbackSignal extends Error {}

function isErrResult(value: unknown): boolean {
  return typeof value === 'object' && value !== null && 'ok' in value && value.ok === false;
}

/** API-07/API-08: commita quando `work` termina bem; desfaz em exceção ou em `Err`. */
export class PrismaUnitOfWork implements UnitOfWork {
  constructor(private readonly prisma: PrismaService) {}

  async run<T>(work: () => Promise<T>): Promise<T> {
    let rejected: { readonly result: T } | undefined;
    try {
      return await this.prisma.$transaction((transaction) =>
        this.prisma.runWithTransaction(transaction, async () => {
          const result = await work();
          if (!isErrResult(result)) return result;
          rejected = { result };
          throw new RollbackSignal('Rollback de um Err dentro da unit of work.');
        }),
      );
    } catch (error) {
      if (rejected && error instanceof RollbackSignal) return rejected.result;
      throw error;
    }
  }
}
