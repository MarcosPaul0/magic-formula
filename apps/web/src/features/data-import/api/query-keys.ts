export const dataImportKeys = {
  all: ['data-imports'] as const,
  status: () => [...dataImportKeys.all, 'status'] as const,
  histories: () => [...dataImportKeys.all, 'history'] as const,
  history: (page: number) => [...dataImportKeys.histories(), page] as const,
  run: (runId: string) => [...dataImportKeys.all, 'run', runId] as const,
};
