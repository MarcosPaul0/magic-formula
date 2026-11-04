import { Decimal, type LocalDate } from '@mf/shared-kernel';

import { ShareScalePolicy } from '../policies/share-scale.policy.js';
import {
  byLiquidityThenTicker,
  isEligibleShareTicker,
  type TickerFacts,
} from '../value-objects/ticker-facts.vo.js';

export interface MarketCapPrices {
  readonly commonPrice: Decimal | undefined;
  readonly preferredPrice: Decimal | undefined;
  /** Soma entre tickers ON e PN; units não entram, porque são compostas pelas duas classes. */
  readonly averageDailyQuantity: Decimal;
}

export interface MarketCapInput extends MarketCapPrices {
  readonly commonShares: Decimal;
  readonly preferredShares: Decimal;
  readonly equity: Decimal;
}

export type MarketCapResult =
  | {
      readonly kind: 'calculated';
      readonly marketCap: Decimal;
      readonly commonShares: Decimal;
      readonly preferredShares: Decimal;
      readonly isPriceEstimated: boolean;
      readonly isShareCountInferred: boolean;
    }
  | { readonly kind: 'no-shares' }
  | { readonly kind: 'no-price' };

/** DET-02: o ticker que deu o preço de uma classe. */
export interface PricingQuote {
  readonly ticker: string;
  readonly price: Decimal;
  readonly tradeDate: LocalDate | undefined;
}

export interface PricingQuotes {
  readonly common: PricingQuote | undefined;
  readonly preferred: PricingQuote | undefined;
}

function mostLiquidQuote(
  tickers: readonly TickerFacts[],
  shareClass: TickerFacts['shareClass'],
): PricingQuote | undefined {
  const priced = tickers
    .filter((ticker) => ticker.shareClass === shareClass)
    .sort(byLiquidityThenTicker)
    .find((ticker) => ticker.lastClose !== undefined);
  if (!priced?.lastClose) return undefined;
  return { ticker: priced.ticker, price: priced.lastClose, tradeDate: priced.lastTradeDate };
}

function isMissingPriceOfHeldClass(shares: Decimal, price: Decimal | undefined): boolean {
  return shares.isPositive() && price === undefined;
}

/** 03 §2.3; AD-005: a escala é decidida com as quantidades informadas e vale para as duas classes. */
export const MarketCapCalculator = {
  /** IND-09: preço de cada classe vem do ticker mais líquido com preço. */
  pricesFrom(tickers: readonly TickerFacts[]): MarketCapPrices {
    const eligible = tickers.filter(isEligibleShareTicker);
    const quotes = MarketCapCalculator.quotesFrom(tickers);
    return {
      commonPrice: quotes.common?.price,
      preferredPrice: quotes.preferred?.price,
      averageDailyQuantity: eligible
        .filter((ticker) => ticker.shareClass !== 'UNIT')
        .reduce((total, ticker) => total.plus(ticker.averageQuantity), Decimal.ZERO),
    };
  },

  /** IND-09, DET-02: o ticker mais líquido com preço em cada classe. */
  quotesFrom(tickers: readonly TickerFacts[]): PricingQuotes {
    const eligible = tickers.filter(isEligibleShareTicker);
    return { common: mostLiquidQuote(eligible, 'ON'), preferred: mostLiquidQuote(eligible, 'PN') };
  },

  calculate(input: MarketCapInput): MarketCapResult {
    const reportedShares = input.commonShares.plus(input.preferredShares);
    if (!reportedShares.isPositive()) return { kind: 'no-shares' };
    const fallbackPrice = input.commonPrice ?? input.preferredPrice;
    if (!fallbackPrice) return { kind: 'no-price' };

    const reportedMarketCap = input.commonShares
      .times(input.commonPrice ?? fallbackPrice)
      .plus(input.preferredShares.times(input.preferredPrice ?? fallbackPrice));
    const scale = ShareScalePolicy.decide({
      marketCap: reportedMarketCap,
      equity: input.equity,
      reportedShares,
      averageDailyQuantity: input.averageDailyQuantity,
    });
    return {
      kind: 'calculated',
      marketCap: reportedMarketCap.times(scale.shareMultiplier),
      commonShares: input.commonShares.times(scale.shareMultiplier),
      preferredShares: input.preferredShares.times(scale.shareMultiplier),
      isPriceEstimated:
        isMissingPriceOfHeldClass(input.commonShares, input.commonPrice) ||
        isMissingPriceOfHeldClass(input.preferredShares, input.preferredPrice),
      isShareCountInferred: scale.isShareCountInferred,
    };
  },
};
