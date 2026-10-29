import { describe, expect, it } from 'vitest';

import { Entity } from './entity.js';

class Company extends Entity<string> {
  constructor(
    id: string,
    readonly name: string,
  ) {
    super(id);
  }
}

describe('KERN-03 Entity', () => {
  it('equals another instance with the same id even when other fields differ', () => {
    const original = new Company('company-1', 'WEG');
    const renamed = new Company('company-1', 'WEG S.A.');

    const isEqual = original.equals(renamed);

    expect(isEqual).toBe(true);
  });

  it('does not equal an instance with a different id', () => {
    const weg = new Company('company-1', 'WEG');
    const other = new Company('company-2', 'WEG');

    const isEqual = weg.equals(other);

    expect(isEqual).toBe(false);
  });

  it('exposes its id', () => {
    const company = new Company('company-1', 'WEG');

    expect(company.id).toBe('company-1');
  });
});
