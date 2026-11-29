import type { UnitOfWork } from '@mf/shared-kernel';

/** Executa o trabalho e falha no commit: prova que eventos só saem depois dele (BUY-10, DEV-07). */
export class FailingCommitUnitOfWork implements UnitOfWork {
  async run<T>(work: () => Promise<T>): Promise<T> {
    await work();
    throw new Error('commit falhou');
  }
}
