import { defineConfig } from 'vitest/config';

/** RNF-QUA-01 / KERN-18: o shared-kernel reprova `pnpm test` abaixo de 90% de linhas e branches. */
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts'],
      thresholds: {
        lines: 90,
        branches: 90,
      },
    },
  },
});
