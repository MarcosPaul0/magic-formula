import { Decimal } from '@mf/shared-kernel';

const THOUSAND = Decimal.fromInteger(1000);
const ONE = Decimal.fromInteger(1);

/** AD-005: limiar de VM/PL, escrito como 3/100 para comparar sem dividir. */
const THRESHOLD_NUMERATOR = Decimal.fromInteger(3);
const THRESHOLD_DENOMINATOR = Decimal.fromInteger(100);

export interface ShareScaleInput {
  /** Calculado com as quantidades informadas e o preço usado no valor de mercado. */
  readonly marketCap: Decimal;
  readonly equity: Decimal;
  readonly reportedShares: Decimal;
  readonly averageDailyQuantity: Decimal;
}

export interface ShareScale {
  readonly shareMultiplier: Decimal;
  readonly isShareCountInferred: boolean;
}

function isMarketCapImplausible(marketCap: Decimal, equity: Decimal): boolean {
  const scaledMarketCap = marketCap.times(THRESHOLD_DENOMINATOR);
  return scaledMarketCap.compareTo(equity.times(THRESHOLD_NUMERATOR)) < 0;
}

function isReportedInThousands(input: ShareScaleInput): boolean {
  if (input.equity.isPositive()) return isMarketCapImplausible(input.marketCap, input.equity);
  return input.averageDailyQuantity.compareTo(input.reportedShares) > 0;
}

/** AD-005 [Adaptação B3]: `composicao_capital` não tem coluna de escala, então ela é inferida. */
export const ShareScalePolicy = {
  decide(input: ShareScaleInput): ShareScale {
    return isReportedInThousands(input)
      ? { shareMultiplier: THOUSAND, isShareCountInferred: true }
      : { shareMultiplier: ONE, isShareCountInferred: false };
  },
};
