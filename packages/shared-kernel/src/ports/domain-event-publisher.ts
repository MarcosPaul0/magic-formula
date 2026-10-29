import type { DomainEvent } from '../domain/domain-event.js';

/** ddd.md: o caso de uso publica `aggregate.pullEvents()` depois do commit, na ordem registrada. */
export interface DomainEventPublisher {
  publishAll(events: readonly DomainEvent[]): Promise<void>;
}
