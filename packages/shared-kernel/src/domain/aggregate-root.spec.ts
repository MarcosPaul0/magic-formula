import { describe, expect, it } from 'vitest';

import { AggregateRoot } from './aggregate-root.js';
import type { DomainEvent } from './domain-event.js';

class TrancheScheduled implements DomainEvent {
  readonly eventName = 'TrancheScheduled';

  constructor(readonly trancheNumber: number) {}
}

class Plan extends AggregateRoot<string> {
  static create(id: string): Plan {
    return new Plan(id);
  }

  scheduleTranche(trancheNumber: number): void {
    this.addEvent(new TrancheScheduled(trancheNumber));
  }
}

describe('KERN-05 AggregateRoot', () => {
  it('returns the events in the order they were recorded', () => {
    const plan = Plan.create('plan-1');
    plan.scheduleTranche(1);
    plan.scheduleTranche(2);
    plan.scheduleTranche(3);

    const events = plan.pullEvents();

    expect(events).toEqual([
      new TrancheScheduled(1),
      new TrancheScheduled(2),
      new TrancheScheduled(3),
    ]);
  });

  it('leaves the aggregate with no events after pulling', () => {
    const plan = Plan.create('plan-1');
    plan.scheduleTranche(1);
    plan.pullEvents();

    const events = plan.pullEvents();

    expect(events).toEqual([]);
  });

  it('is an entity compared by id', () => {
    const isEqual = Plan.create('plan-1').equals(Plan.create('plan-1'));

    expect(isEqual).toBe(true);
  });
});
