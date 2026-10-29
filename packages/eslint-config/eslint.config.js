import { defineConfig } from 'eslint/config';

import { base } from './dist/index.js';

export default defineConfig(base, {
  languageOptions: {
    parserOptions: { tsconfigRootDir: import.meta.dirname },
  },
});
