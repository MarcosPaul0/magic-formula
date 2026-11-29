import { Decimal } from '@mf/shared-kernel';

export interface EarningsYieldInput {
  readonly ebitTtm: Decimal;
  readonly marketCap: Decimal;
  readonly currentLoans: Decimal;
  readonly nonCurrentLoans: Decimal;
  readonly cash: Decimal;
  readonly financialInvestments: Decimal;
  readonly leaseLiabilities: Decimal;
  /** Ausente vale zero: a conta 2.03.09 só existe em quem tem minoritários. */
  readonly minorityInterest: Decimal | undefined;
}

export interface EarningsYieldSettings {
  readonly includeLeasesInDebt: boolean;
  readonly includeMinorityInterestInEv: boolean;
}

export interface EarningsYieldResult {
  readonly netDebt: Decimal;
  readonly enterpriseValue: Decimal;
  /** Indefinido se o EV é ≤ 0, caso que U10 exclui (03 §2.4). */
  readonly earningsYield: Decimal | undefined;
}

function netDebtOf(input: EarningsYieldInput, settings: EarningsYieldSettings): Decimal {
  const financialDebt = input.currentLoans
    .plus(input.nonCurrentLoans)
    .minus(input.cash)
    .minus(input.financialInvestments);
  const leases = settings.includeLeasesInDebt ? input.leaseLiabilities : Decimal.ZERO;
  const minorities = settings.includeMinorityInterestInEv
    ? (input.minorityInterest ?? Decimal.ZERO)
    : Decimal.ZERO;
  return financialDebt.plus(leases).plus(minorities);
}

function ratioOverPositive(numerator: Decimal, denominator: Decimal): Decimal | undefined {
  if (denominator.isNegative()) return undefined;
  const ratio = numerator.dividedBy(denominator);
  return ratio.ok ? ratio.value : undefined;
}

/** Livro p. 124; 03 §2.4. A dívida líquida pode ser negativa, e nada é arredondado (IND-08). */
export const EarningsYieldCalculator = {
  calculate(input: EarningsYieldInput, settings: EarningsYieldSettings): EarningsYieldResult {
    const netDebt = netDebtOf(input, settings);
    const enterpriseValue = input.marketCap.plus(netDebt);
    return {
      netDebt,
      enterpriseValue,
      earningsYield: ratioOverPositive(input.ebitTtm, enterpriseValue),
    };
  },
};
