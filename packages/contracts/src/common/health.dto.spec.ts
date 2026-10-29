import { describe, expect, it } from 'vitest';

import { HealthResponseSchema } from './health.dto.js';

describe('API-01 HealthResponseSchema', () => {
  it('accepts the healthy body {"status":"ok","database":"up"}', () => {
    const body = { status: 'ok', database: 'up' };

    const result = HealthResponseSchema.safeParse(body);

    expect(result.success).toBe(true);
  });

  it('rejects an unknown status', () => {
    const body = { status: 'healthy', database: 'up' };

    const result = HealthResponseSchema.safeParse(body);

    expect(result.success).toBe(false);
  });

  it('rejects a body without database', () => {
    const body = { status: 'ok' };

    const result = HealthResponseSchema.safeParse(body);

    expect(result.success).toBe(false);
  });
});

describe('API-02 HealthResponseSchema', () => {
  it('accepts the unhealthy body {"status":"error","database":"down"}', () => {
    const body = { status: 'error', database: 'down' };

    const result = HealthResponseSchema.safeParse(body);

    expect(result.success).toBe(true);
  });

  it('rejects an unknown database state', () => {
    const body = { status: 'error', database: 'offline' };

    const result = HealthResponseSchema.safeParse(body);

    expect(result.success).toBe(false);
  });
});
