import { describe, expect, it } from 'vitest';

import { DomainError } from '../domain/domain-error.js';
import { err, ok } from './result.js';

class SampleError extends DomainError {
  constructor() {
    super('SAMPLE_FAILED', 'Operação de exemplo falhou. Tente novamente.');
  }
}

describe('KERN-01 Result', () => {
  it('exposes ok true and the value for ok(v)', () => {
    const result = ok(42);

    expect(result.ok).toBe(true);
    expect(result.value).toBe(42);
  });

  it('exposes ok false and the error for err(e)', () => {
    const error = new SampleError();

    const result = err(error);

    expect(result.ok).toBe(false);
    expect(result.error).toBe(error);
  });
});
