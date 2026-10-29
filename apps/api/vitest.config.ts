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
