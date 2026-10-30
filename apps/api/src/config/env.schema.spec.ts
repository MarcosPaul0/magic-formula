import { describe, expect, it } from 'vitest';

import { parseEnv } from './env.schema.js';

describe('API-11 parseEnv', () => {
  it('throws naming PORT when PORT is not a number', () => {
    const raw = { PORT: 'abc' };

    const parse = () => parseEnv(raw);

    expect(parse).toThrow(/PORT/);
  });

  it('throws naming NODE_ENV when NODE_ENV is unknown', () => {
    const raw = { NODE_ENV: 'staging' };

    const parse = () => parseEnv(raw);

    expect(parse).toThrow(/NODE_ENV/);
  });

  it('parses a valid PORT as a number', () => {
    const raw = { PORT: '4000' };

    const env = parseEnv(raw);

    expect(env.PORT).toBe(4000);
  });
});

describe('API-12 parseEnv', () => {
  it('defaults HOST to 127.0.0.1 when HOST is not set', () => {
    const raw = {};

    const env = parseEnv(raw);

    expect(env.HOST).toBe('127.0.0.1');
  });

  it('keeps an explicit HOST', () => {
    const raw = { HOST: '0.0.0.0' };

    const env = parseEnv(raw);

    expect(env.HOST).toBe('0.0.0.0');
  });

  it('applies the documented defaults for the other variables', () => {
    const raw = {};

    const env = parseEnv(raw);

    expect(env).toEqual({
      NODE_ENV: 'development',
      HOST: '127.0.0.1',
      PORT: 3000,
      DATABASE_URL: 'file:../../data/app.db',
      RAW_DATA_DIR: '../../data/raw',
      LOG_LEVEL: 'info',
      WEB_DIST_DIR: '../web/dist',
      MARKET_DATA_SCHEDULE_ENABLED: true,
      MARKET_DATA_QUOTES_CRON: '30 21 * * 1-5',
      MARKET_DATA_CDI_CRON: '45 21 * * *',
      MARKET_DATA_CVM_CRON: '0 6 * * 6',
      MARKET_DATA_CVM_WINDOW_CRON: '0 6 * * *',
    });
  });
});
