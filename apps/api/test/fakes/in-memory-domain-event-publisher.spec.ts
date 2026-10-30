import { describe, expect, it } from 'vitest';

import type { DomainEvent, DomainEventPublisher } from '@mf/shared-kernel';

import { InMemoryDomainEventPublisher } from './in-memory-domain-event-publisher.js';

interface PurchaseConfirmed extends DomainEvent {
  readonly planId: string;
  readonly ticker: string;
}

const purchaseConfirmed = (ticker: string): PurchaseConfirmed => ({
  eventName: 'portfolio.purchase-confirmed',
  planId: 'plan-1',
  ticker,
});

describe('API-09 InMemoryDomainEventPublisher', () => {
  it('records every published event in order with its eventName and payload', async () => {
    const publisher = new InMemoryDomainEventPublisher();
    const port: DomainEventPublisher = publisher;
    const scheduled: DomainEvent = { eventName: 'portfolio.tranche-scheduled' };

    await port.publishAll([purchaseConfirmed('WEGE3'), scheduled]);
    await port.publishAll([purchaseConfirmed('PETR4')]);

    expect(publisher.published).toEqual([
      { eventName: 'portfolio.purchase-confirmed', planId: 'plan-1', ticker: 'WEGE3' },
      { eventName: 'portfolio.tranche-scheduled' },
      { eventName: 'portfolio.purchase-confirmed', planId: 'plan-1', ticker: 'PETR4' },
    ]);
  });

  it('starts with no published events and accepts an empty batch', async () => {
    const publisher = new InMemoryDomainEventPublisher();

    await publisher.publishAll([]);

    expect(publisher.published).toEqual([]);
  });
});
