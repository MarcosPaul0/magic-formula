import { describe, expect, it } from 'vitest';

import { aTickerListing } from '../../../../../test/builders/company.builder.js';

describe('TickerListing', () => {
  it('keeps class, segment and situation, and uses the ticker as identity', () => {
    const listing = aTickerListing('ON', true);

    expect(listing.id).toBe('WEGE3');
    expect(listing.ticker.value).toBe('WEGE3');
    expect(listing.cnpj.value).toBe('84429695000111');
    expect(listing.shareClass).toBe('ON');
    expect(listing.market).toBe('Bolsa');
    expect(listing.listingSegment).toBe('Novo Mercado');
    expect(listing.isActive).toBe(true);
  });

  it('holds an inactive listing', () => {
    expect(aTickerListing('PN', false).isActive).toBe(false);
  });
});
