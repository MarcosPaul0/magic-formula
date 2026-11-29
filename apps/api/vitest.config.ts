import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

/**
 * Um único config com dois projetos: `pnpm test` roda `unit` e `pnpm test:int` roda `int`.
 * O esbuild do Vite não emite metadata de decorators; o SWC emite, e a DI do Nest depende disso.
 */
export default defineConfig({
  plugins: [
    swc.vite({
      jsc: {
        parser: { syntax: 'typescript', decorators: true },
        transform: { legacyDecorator: true, decoratorMetadata: true },
        target: 'es2023',
      },
      module: { type: 'es6' },
    }),
  ],
  test: {
    // RNF-QUA-01, DOC-03: só roda com `--coverage`; `pnpm test` continua igual.
    coverage: {
      provider: 'v8',
      include: [
        'src/modules/screening/domain/**/*.ts',
        'src/modules/portfolio/domain/**/*.ts',
        'src/modules/market-data/domain/services/trailing-twelve-months.calculator.ts',
        'src/modules/market-data/domain/services/current-statement.selector.ts',
        'src/modules/market-data/domain/policies/ticker-completion.policy.ts',
        'src/modules/market-data/domain/value-objects/statement-facts.vo.ts',
        'src/modules/market-data/domain/errors/missing-ebit-terms.error.ts',
      ],
      exclude: ['**/*.spec.ts'],
      thresholds: { lines: 90, branches: 90 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.spec.ts', 'test/fakes/**/*.spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'int',
          include: ['test/integration/**/*.int-spec.ts'],
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
