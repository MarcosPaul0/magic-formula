import { defineConfig } from 'eslint/config';

import { react } from '@mf/eslint-config';

export default defineConfig(
  // Gerado pelo shadcn CLI; ajustes só via tema ou variants (frontend-react.md).
  { ignores: ['src/components/ui/**', 'src/hooks/use-mobile.ts'] },
  react,
  {
    languageOptions: {
      parserOptions: { tsconfigRootDir: import.meta.dirname },
    },
  },
);
