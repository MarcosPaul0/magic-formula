export const universeKeys = {
  all: ['universe'] as const,
  byAsOf: (asOf: string | undefined) => [...universeKeys.all, asOf ?? 'latest'] as const,
};
