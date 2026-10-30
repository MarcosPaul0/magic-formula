import type { UnitOfWork } from '@mf/shared-kernel';

/** Fake da porta `UnitOfWork` para testes de aplicação: executa o trabalho sem transação. */
export class InlineUnitOfWork implements UnitOfWork {
  run<T>(work: () => Promise<T>): Promise<T> {
    return work();
  }
}
