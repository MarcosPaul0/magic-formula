import type { EventEmitter2 } from '@nestjs/event-emitter';

import type { DomainEvent, DomainEventPublisher } from '@mf/shared-kernel';

/** API-09 / ddd.md: eventos saem na ordem registrada, pelo nome `<contexto>.<evento-kebab>`. */
export class NestDomainEventPublisher implements DomainEventPublisher {
  constructor(private readonly emitter: EventEmitter2) {}

  async publishAll(events: readonly DomainEvent[]): Promise<void> {
    for (const event of events) {
      await this.emitter.emitAsync(event.eventName, event);
    }
  }
}
