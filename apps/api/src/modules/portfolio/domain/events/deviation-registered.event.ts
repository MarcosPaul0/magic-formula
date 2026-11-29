import type { DomainEvent } from '@mf/shared-kernel';

import type { DeviationKind } from '../model/deviation.entity.js';

/** DEV-07: o usuário não seguiu a recomendação (livro p. 109–110); payload serializável. */
export class DeviationRegistered implements DomainEvent {
  readonly eventName = 'portfolio.deviation-registered';

  constructor(
    readonly planId: string,
    readonly deviationId: string,
    readonly kind: DeviationKind,
    readonly ticker: string,
    readonly trancheNumber: number,
  ) {}
}
