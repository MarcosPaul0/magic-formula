import { describe, expect, it } from 'vitest';

import { DomainError } from './domain-error.js';

class PlanNotFoundError extends DomainError {
  constructor(planId: string) {
    super('PLAN_NOT_FOUND', 'Plano não encontrado. Confira o identificador.', { planId });
  }
}

class SampleError extends DomainError {
  constructor() {
    super('SAMPLE_FAILED', 'Operação de exemplo falhou. Tente novamente.');
  }
}

describe('KERN-02 DomainError', () => {
  it('carries a stable code, a pt-BR message and details', () => {
    const error = new PlanNotFoundError('plan-1');

    expect(error.code).toBe('PLAN_NOT_FOUND');
    expect(error.message).toBe('Plano não encontrado. Confira o identificador.');
    expect(error.details).toEqual({ planId: 'plan-1' });
  });

  it('leaves details undefined when none are given', () => {
    const error = new SampleError();

    expect(error.code).toBe('SAMPLE_FAILED');
    expect(error.details).toBeUndefined();
  });

  it('is an Error named after the concrete class', () => {
    const error = new SampleError();

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('SampleError');
  });
});
