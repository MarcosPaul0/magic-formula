import { describe, expect, it } from 'vitest';

import { SystemClock } from './system-clock.js';

describe('API-10 SystemClock', () => {
  it('returns 2026-10-28 for the instant 2026-10-29T01:30:00Z (America/Sao_Paulo)', () => {
    const clock = new SystemClock(() => new Date('2026-10-29T01:30:00Z'));

    const today = clock.today();

    expect(today.toString()).toBe('2026-10-28');
  });

  it('switches to the next day at midnight in Sao Paulo (03:00Z)', () => {
    const clock = new SystemClock(() => new Date('2026-10-29T03:00:00Z'));

    const today = clock.today();

    expect(today.toString()).toBe('2026-10-29');
  });

  it('returns the current instant from now()', () => {
    const instant = new Date('2026-10-29T01:30:00Z');
    const clock = new SystemClock(() => instant);

    const now = clock.now();

    expect(now.toISOString()).toBe('2026-10-29T01:30:00.000Z');
  });
});
