import { defineConfig } from 'eslint/config';

import { base } from '@mf/eslint-config';

export default defineConfig(base, {
  languageOptions: {
    parserOptions: { tsconfigRootDir: import.meta.dirname },
  },
});
