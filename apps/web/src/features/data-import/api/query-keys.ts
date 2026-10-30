export const dataImportKeys = {
  all: ['data-imports'] as const,
  status: () => [...dataImportKeys.all, 'status'] as const,
  history: (page: number) => [...dataImportKeys.all, 'history', page] as const,
  run: (runId: string) => [...dataImportKeys.all, 'run', runId] as const,
};
