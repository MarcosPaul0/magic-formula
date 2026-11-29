import type { Decimal } from '@mf/shared-kernel';

import {
  byLiquidityThenTicker,
  isEligibleShareTicker,
  type TickerFacts,
} from '../value-objects/ticker-facts.vo.js';

export interface CompanyLiquidity {
  readonly liquidity: Decimal;
  readonly representativeTicker: string;
}

/**
 * 03 §1.3: o maior volume médio entre os tickers elegíveis. A média por ticker, com zero nos
 * pregões sem negócio, vem pronta do `market-data` e é provada em `fundamentals-reader.int-spec.ts`.
 */
export const LiquidityCalculator = {
  /** Indefinido sem ticker elegível, caso que U2 exclui antes de a liquidez importar. */
  calculate(tickers: readonly TickerFacts[]): CompanyLiquidity | undefined {
    const mostLiquid = tickers.filter(isEligibleShareTicker).sort(byLiquidityThenTicker)[0];
    return (
      mostLiquid && {
        liquidity: mostLiquid.averageVolume,
        representativeTicker: mostLiquid.ticker,
      }
    );
  },
};
