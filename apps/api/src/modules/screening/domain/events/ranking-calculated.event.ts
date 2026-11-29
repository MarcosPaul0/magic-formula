import type { DomainEvent } from '@mf/shared-kernel';

/** RF-RNK-03: um snapshot novo foi criado; payload serializável. */
export class RankingCalculated implements DomainEvent {
  readonly eventName = 'screening.ranking-calculated';

  constructor(
    readonly snapshotId: string,
    readonly asOf: string,
    readonly universeSize: number,
  ) {}
}
