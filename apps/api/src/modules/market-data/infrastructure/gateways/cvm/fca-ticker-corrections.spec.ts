import { describe, expect, it } from 'vitest';

import { TickerCompletionPolicy } from '../../../domain/policies/ticker-completion.policy.js';
import { FCA_TICKER_CORRECTIONS } from './fca-ticker-corrections.js';

const CSN = '33042730000104';
const CEA = '45242914000105';
const BRISANET = '04601397000128';

describe('AD-007 FCA_TICKER_CORRECTIONS', () => {
  it('TKR-01 covers exactly the six known issuers', () => {
    expect([...FCA_TICKER_CORRECTIONS.entries()]).toEqual([
      [CSN, 'CSNA'],
      ['08902291000115', 'CMIN'],
      ['30306294000145', 'BPAC'],
      ['03853896000140', 'MBRF'],
      [CEA, 'CEAB'],
      [BRISANET, 'BRST'],
    ]);
  });

  it('TKR-01 considers the quoted tickers of the issuer code and drops the invalid FCA ticker', () => {
    const tickers = TickerCompletionPolicy.complete({
      cnpj: CSN,
      listings: [{ ticker: 'ADR3', shareClass: 'ON', isActive: true, market: 'Bolsa' }],
      quotedTickers: [
        { ticker: 'CSNA3', specification: 'ON      ' },
        { ticker: 'CSNA53', specification: 'ON  P   ' },
        { ticker: 'WEGE3', specification: 'ON      NM' },
      ],
      issuerCodeCorrections: FCA_TICKER_CORRECTIONS,
    });

    expect(tickers).toEqual([
      { ticker: 'CSNA3', shareClass: 'ON', isActive: true, market: 'Bolsa' },
    ]);
  });

  it('TKR-01 ignores the FCA end date of a corrected issuer', () => {
    const tickers = TickerCompletionPolicy.complete({
      cnpj: CEA,
      listings: [{ ticker: 'CEAB3', shareClass: 'ON', isActive: false, market: 'Bolsa' }],
      quotedTickers: [{ ticker: 'CEAB3', specification: 'ON      NM' }],
      issuerCodeCorrections: FCA_TICKER_CORRECTIONS,
    });

    expect(tickers).toEqual([
      { ticker: 'CEAB3', shareClass: 'ON', isActive: true, market: 'Bolsa' },
    ]);
  });

  it('TKR-01 ignores the FCA market of a corrected issuer', () => {
    const tickers = TickerCompletionPolicy.complete({
      cnpj: BRISANET,
      listings: [
        { ticker: 'BRST3', shareClass: 'ON', isActive: true, market: 'Balcão Não-Organizado' },
      ],
      quotedTickers: [],
      issuerCodeCorrections: FCA_TICKER_CORRECTIONS,
    });

    expect(tickers).toEqual([
      { ticker: 'BRST3', shareClass: 'ON', isActive: true, market: 'Bolsa' },
    ]);
  });
});
