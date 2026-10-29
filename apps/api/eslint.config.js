import { defineConfig } from 'eslint/config';

import { nest } from '@mf/eslint-config';

export default defineConfig({ ignores: ['test/fixtures/**'] }, nest, {
  languageOptions: {
    parserOptions: { tsconfigRootDir: import.meta.dirname },
  },
});
