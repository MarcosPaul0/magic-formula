import type { DomainEvent, DomainEventPublisher } from '@mf/shared-kernel';

/** Fake da porta `DomainEventPublisher`: guarda os eventos na ordem publicada. */
export class InMemoryDomainEventPublisher implements DomainEventPublisher {
  private readonly events: DomainEvent[] = [];

  get published(): readonly DomainEvent[] {
    return [...this.events];
  }

  publishAll(events: readonly DomainEvent[]): Promise<void> {
    this.events.push(...events);
    return Promise.resolve();
  }
}
