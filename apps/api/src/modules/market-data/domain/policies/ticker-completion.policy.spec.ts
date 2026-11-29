import { describe, expect, it } from 'vitest';

import {
  type ListedTicker,
  type QuotedTicker,
  TickerCompletionPolicy,
} from './ticker-completion.policy.js';

const KLABIN_UNIT: ListedTicker = {
  ticker: 'KLBN11',
  shareClass: 'UNIT',
  isActive: true,
  market: 'Bolsa',
};

function complete(listings: readonly ListedTicker[], quotedTickers: readonly QuotedTicker[]) {
  return TickerCompletionPolicy.complete({
    cnpj: '89637490000145',
    listings,
    quotedTickers,
    issuerCodeCorrections: new Map(),
  });
}

describe('AD-007 TickerCompletionPolicy', () => {
  it('TKR-02 adds the quoted tickers of the same issuer code as active on the Bolsa market', () => {
    const tickers = complete(
      [KLABIN_UNIT],
      [
        { ticker: 'KLBN3', specification: 'ON      N2' },
        { ticker: 'KLBN4', specification: 'PN      N2' },
        { ticker: 'WEGE3', specification: 'ON      NM' },
      ],
    );

    expect(tickers).toEqual([
      KLABIN_UNIT,
      { ticker: 'KLBN3', shareClass: 'ON', isActive: true, market: 'Bolsa' },
      { ticker: 'KLBN4', shareClass: 'PN', isActive: true, market: 'Bolsa' },
    ]);
  });

  it.each(['5', '6', '7', '8'])('TKR-02 accepts the final %s', (suffix) => {
    const ticker = `KLBN${suffix}`;

    const tickers = complete([KLABIN_UNIT], [{ ticker, specification: 'PNA     N2' }]);

    expect(tickers.map((item) => item.ticker)).toEqual(['KLBN11', ticker]);
  });

  it('TKR-02 requires an active FCA ticker to complete by prefix', () => {
    const inactive: ListedTicker = { ...KLABIN_UNIT, isActive: false };

    const tickers = complete([inactive], [{ ticker: 'KLBN3', specification: 'ON      N2' }]);

    expect(tickers).toEqual([inactive]);
  });

  it('TKR-02 ignores a quoted ticker whose specification is not ON, PN or UNT', () => {
    const tickers = complete([KLABIN_UNIT], [{ ticker: 'KLBN4', specification: 'DRN' }]);

    expect(tickers).toEqual([KLABIN_UNIT]);
  });

  it('TKR-02 keeps class, status and market of a ticker that is also in the FCA', () => {
    const fcaListing: ListedTicker = {
      ticker: 'KLBN3',
      shareClass: 'PN',
      isActive: false,
      market: 'Balcão Organizado',
    };

    const tickers = complete(
      [KLABIN_UNIT, fcaListing],
      [{ ticker: 'KLBN3', specification: 'ON      N2' }],
    );

    expect(tickers).toEqual([KLABIN_UNIT, fcaListing]);
  });

  it('TKR-03 derives the class of an added ticker from the specification, not the final digit', () => {
    const tickers = complete(
      [KLABIN_UNIT],
      [
        { ticker: 'KLBN3', specification: 'PN      N2' },
        { ticker: 'KLBN4', specification: 'ON      N2' },
        { ticker: 'KLBN8', specification: 'UNT     N2' },
      ],
    );

    expect(tickers.map(({ ticker, shareClass }) => [ticker, shareClass])).toEqual([
      ['KLBN11', 'UNIT'],
      ['KLBN3', 'PN'],
      ['KLBN4', 'ON'],
      ['KLBN8', 'UNIT'],
    ]);
  });

  it('TKR-04 ignores a ticker of the issuer whose final is outside the list', () => {
    const azul: ListedTicker = {
      ticker: 'AZUL3',
      shareClass: 'ON',
      isActive: true,
      market: 'Bolsa',
    };

    const tickers = complete(
      [azul],
      [
        { ticker: 'AZUL53', specification: 'ON  P   N2' },
        { ticker: 'AZUL97', specification: 'UNT     N2' },
      ],
    );

    expect(tickers).toEqual([azul]);
  });
});
