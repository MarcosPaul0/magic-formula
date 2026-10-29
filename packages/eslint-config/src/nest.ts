import type { Linter } from 'eslint';
import { defineConfig } from 'eslint/config';

import { base } from './base.js';

export const nest: Linter.Config[] = defineConfig(base, {
  languageOptions: {
    parserOptions: { emitDecoratorMetadata: true, experimentalDecorators: true },
  },
  rules: {
    // Módulos Nest são classes vazias decoradas com @Module.
    '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
  },
});
