import { defineConfig } from 'eslint/config';

import { nest } from '@mf/eslint-config';

export default defineConfig(nest, {
  languageOptions: {
    parserOptions: { tsconfigRootDir: import.meta.dirname },
  },
});
