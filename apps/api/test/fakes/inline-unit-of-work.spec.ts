import { describe, expect, it } from 'vitest';

import { DomainError, err, ok, type UnitOfWork } from '@mf/shared-kernel';

import { InlineUnitOfWork } from './inline-unit-of-work.js';

class SampleRejectedError extends DomainError {
  constructor() {
    super('SAMPLE_REJECTED', 'Amostra rejeitada.');
  }
}

describe('API-07 InlineUnitOfWork', () => {
  it('runs the work and returns its Ok result', async () => {
    const unitOfWork: UnitOfWork = new InlineUnitOfWork();

    const result = await unitOfWork.run(() => Promise.resolve(ok('saved')));

    expect(result).toEqual(ok('saved'));
  });

  it('returns the Err result unchanged', async () => {
    const unitOfWork: UnitOfWork = new InlineUnitOfWork();
    const rejection = err(new SampleRejectedError());

    const result = await unitOfWork.run(() => Promise.resolve(rejection));

    expect(result).toBe(rejection);
  });

  it('propagates an exception thrown by the work', async () => {
    const unitOfWork: UnitOfWork = new InlineUnitOfWork();
    const failure = new Error('falha inesperada');

    const running = unitOfWork.run(() => Promise.reject(failure));

    await expect(running).rejects.toBe(failure);
  });
});
