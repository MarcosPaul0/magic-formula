import type { Server } from 'node:http';
import { join } from 'node:path';

import type { INestApplication } from '@nestjs/common';
import { afterEach, describe, expect, it } from 'vitest';

import { bootstrap } from '../../src/bootstrap.js';
import { parseEnv } from '../../src/config/env.schema.js';
import { createTestDatabase, type TestDatabase } from './support/create-test-app.js';

describe('API-12 bootstrap without HOST', () => {
  let app: INestApplication<Server> | undefined;
  let database: TestDatabase | undefined;

  afterEach(async () => {
    await app?.close();
    await database?.cleanup();
  });

  it('listens only on 127.0.0.1', async () => {
    database = await createTestDatabase();
    const env = {
      ...parseEnv({
        NODE_ENV: 'test',
        LOG_LEVEL: 'silent',
        DATABASE_URL: database.databaseUrl,
        RAW_DATA_DIR: join(database.directory, 'raw'),
        MARKET_DATA_SCHEDULE_ENABLED: 'false',
      }),
      // Porta livre escolhida pelo SO; o schema exige PORT ≥ 1 no boot real.
      PORT: 0,
    };

    app = await bootstrap(env);

    expect(app.getHttpServer().address()).toMatchObject({ address: '127.0.0.1' });
  });
});
