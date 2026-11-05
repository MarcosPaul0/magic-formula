export const universeKeys = {
  all: ['universe'] as const,
  byAsOf: (asOf: string | undefined) => [...universeKeys.all, asOf ?? 'latest'] as const,
};

/** `latest` e o id de um snapshot ficam em chaves separadas: o mais recente muda, um id não. */
export const rankingKeys = {
  all: ['ranking-snapshots'] as const,
  list: () => [...rankingKeys.all, 'list'] as const,
  snapshot: (idOrLatest: string) => [...rankingKeys.all, 'snapshot', idOrLatest] as const,
  company: (idOrLatest: string, ticker: string) =>
    [...rankingKeys.snapshot(idOrLatest), 'company', ticker] as const,
  comparison: (fromId: string, toId: string) =>
    [...rankingKeys.all, 'comparison', fromId, toId] as const,
  history: (ticker: string) => [...rankingKeys.all, 'history', ticker] as const,
};
