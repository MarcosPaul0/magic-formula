import { defineConfig } from 'prisma/config';

import { parseEnv } from './src/config/env.schema.js';

/** DB-01/DB-02: schema multi-arquivo em prisma/schema e migrações em prisma/migrations. */
export default defineConfig({
  schema: 'prisma/schema',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: parseEnv(process.env).DATABASE_URL },
});
