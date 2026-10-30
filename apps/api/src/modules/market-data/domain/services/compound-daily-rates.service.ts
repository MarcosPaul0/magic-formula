import { Decimal, Percentage } from '@mf/shared-kernel';

const ONE = Decimal.fromInteger(1);

/** BEN-03: acumula taxas diárias, como a série oficial SGS 4391 faz para o mês. */
export function compoundDailyRates(dailyRates: readonly Percentage[]): Percentage {
  const factor = dailyRates.reduce(
    (accumulated, rate) => accumulated.times(ONE.plus(rate.fraction)),
    ONE,
  );
  return Percentage.fromFraction(factor.minus(ONE));
}
