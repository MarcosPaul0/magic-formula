import { Decimal, type Result } from '@mf/shared-kernel';

/** [Adaptação B3] Lote padrão da B3 quando o mercado fracionário não é usado (03 §4.4). */
const ROUND_LOT = 100;

export interface QuantitySizingInput {
  /** Capital do lote. */
  readonly capital: Decimal;
  /** Tamanho do lote: o capital é dividido em partes iguais por ele. */
  readonly count: number;
  readonly price: Decimal;
  readonly allowFractionalShares: boolean;
}

export interface SuggestedQuantity {
  /** Ações são inteiras. */
  readonly quantity: number;
  readonly value: Decimal;
}

/** RF-CAR-03, 03 §4.4: peso igual dentro do lote. */
export const EqualWeightQuantitySizer = {
  size(input: QuantitySizingInput): SuggestedQuantity {
    const perStock = unwrap(input.capital.dividedBy(Decimal.fromInteger(input.count)));
    const quantity = input.allowFractionalShares
      ? wholeShares(perStock, input.price)
      : wholeShares(perStock, input.price.times(Decimal.fromInteger(ROUND_LOT))) * ROUND_LOT;
    return { quantity, value: input.price.times(Decimal.fromInteger(quantity)) };
  },

  /** REC-05: sobra = capital do lote − Σ valor. */
  leftover(capital: Decimal, values: readonly Decimal[]): Decimal {
    return values.reduce((remaining, value) => remaining.minus(value), capital);
  },
};

/** REC-03: floor(valor / preço); preço e tamanho > 0 vêm do ranking e do cronograma. */
function wholeShares(amount: Decimal, unitPrice: Decimal): number {
  return Number(unwrap(amount.dividedBy(unitPrice)).floor().toString());
}

function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw result.error;
  return result.value;
}
