import { EventEmitter2 } from '@nestjs/event-emitter';
import { describe, expect, it } from 'vitest';

import type { DomainEvent } from '@mf/shared-kernel';

import { NestDomainEventPublisher } from './nest-domain-event-publisher.js';

interface PurchaseConfirmed extends DomainEvent {
  readonly planId: string;
  readonly ticker: string;
}

const purchaseConfirmed = (ticker: string): PurchaseConfirmed => ({
  eventName: 'portfolio.purchase-confirmed',
  planId: 'plan-1',
  ticker,
});

const positionSold: DomainEvent & { readonly ticker: string } = {
  eventName: 'portfolio.position-sold',
  ticker: 'WEGE3',
};

describe('API-09 NestDomainEventPublisher', () => {
  it('emits each event in order under its eventName with its payload', async () => {
    const emitter = new EventEmitter2();
    const received: { name: string; payload: unknown }[] = [];
    emitter.on('portfolio.purchase-confirmed', (payload: unknown) => {
      received.push({ name: 'portfolio.purchase-confirmed', payload });
    });
    emitter.on('portfolio.position-sold', (payload: unknown) => {
      received.push({ name: 'portfolio.position-sold', payload });
    });
    const events = [purchaseConfirmed('WEGE3'), positionSold, purchaseConfirmed('VALE3')];

    await new NestDomainEventPublisher(emitter).publishAll(events);

    expect(received).toEqual([
      { name: 'portfolio.purchase-confirmed', payload: events[0] },
      { name: 'portfolio.position-sold', payload: events[1] },
      { name: 'portfolio.purchase-confirmed', payload: events[2] },
    ]);
  });

  it('waits for async listeners of an event before emitting the next one', async () => {
    const emitter = new EventEmitter2();
    const order: string[] = [];
    // EventEmitter2 tipa listeners como `void`, mas `emitAsync` aguarda a Promise que eles devolvem.
    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    emitter.on('portfolio.purchase-confirmed', async () => {
      await new Promise((resolve) => setImmediate(resolve));
      order.push('purchase-confirmed handled');
    });
    emitter.on('portfolio.position-sold', () => {
      order.push('position-sold handled');
    });

    await new NestDomainEventPublisher(emitter).publishAll([
      purchaseConfirmed('WEGE3'),
      positionSold,
    ]);

    expect(order).toEqual(['purchase-confirmed handled', 'position-sold handled']);
  });
});
