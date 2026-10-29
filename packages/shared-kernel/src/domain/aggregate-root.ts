import type { DomainEvent } from './domain-event.js';
import { Entity } from './entity.js';

/** patterns.md: o agregado registra eventos; o caso de uso publica `pullEvents()` após o commit. */
export abstract class AggregateRoot<Id> extends Entity<Id> {
  private events: DomainEvent[] = [];

  protected addEvent(event: DomainEvent): void {
    this.events.push(event);
  }

  pullEvents(): readonly DomainEvent[] {
    const pulled = this.events;
    this.events = [];
    return pulled;
  }
}
