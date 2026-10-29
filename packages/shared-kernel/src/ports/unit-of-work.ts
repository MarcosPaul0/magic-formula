/** patterns.md: uma transação por caso de uso; a infraestrutura abre e fecha a transação. */
export interface UnitOfWork {
  run<T>(work: () => Promise<T>): Promise<T>;
}
