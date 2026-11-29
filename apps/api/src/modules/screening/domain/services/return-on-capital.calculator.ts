import type { Decimal } from '@mf/shared-kernel';

import type { WorkingCapitalPolicy } from '../policies/working-capital.policy.js';

export interface ReturnOnCapitalInput {
  readonly ebitTtm: Decimal;
  readonly currentAssets: Decimal;
  readonly cash: Decimal;
  readonly financialInvestments: Decimal;
  readonly currentLiabilities: Decimal;
  readonly currentLoans: Decimal;
  readonly fixedAssets: Decimal;
}

export interface ReturnOnCapitalResult {
  readonly netWorkingCapital: Decimal;
  readonly tangibleCapital: Decimal;
  /** Indefinido se o capital tangível é ≤ 0, caso que U10 exclui (03 §2.2). */
  readonly returnOnCapital: Decimal | undefined;
}

function ratioOverPositive(numerator: Decimal, denominator: Decimal): Decimal | undefined {
  if (denominator.isNegative()) return undefined;
  const ratio = numerator.dividedBy(denominator);
  return ratio.ok ? ratio.value : undefined;
}

/** Livro p. 123-124; 03 §2.2. O intangível fica fora, e nada é arredondado (IND-08). */
export const ReturnOnCapitalCalculator = {
  calculate(input: ReturnOnCapitalInput, policy: WorkingCapitalPolicy): ReturnOnCapitalResult {
    const operatingAssets = input.currentAssets.minus(input.cash).minus(input.financialInvestments);
    const operatingLiabilities = input.currentLiabilities.minus(input.currentLoans);
    const netWorkingCapital = operatingAssets.minus(operatingLiabilities);
    const tangibleCapital = policy.adjust(netWorkingCapital).plus(input.fixedAssets);
    return {
      netWorkingCapital,
      tangibleCapital,
      returnOnCapital: ratioOverPositive(input.ebitTtm, tangibleCapital),
    };
  },
};
