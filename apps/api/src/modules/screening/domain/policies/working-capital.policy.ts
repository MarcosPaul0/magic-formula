import { Decimal } from '@mf/shared-kernel';

/** patterns.md (Strategy): como o capital de giro líquido entra no capital tangível. */
export interface WorkingCapitalPolicy {
  adjust(netWorkingCapital: Decimal): Decimal;
}

/** [Adaptação B3] O livro não trata capital de giro negativo; o piso evita ROC artificial (03 §2.2). */
const FLOOR_AT_ZERO: WorkingCapitalPolicy = {
  adjust: (netWorkingCapital) =>
    netWorkingCapital.isNegative() ? Decimal.ZERO : netWorkingCapital,
};

const RAW: WorkingCapitalPolicy = {
  adjust: (netWorkingCapital) => netWorkingCapital,
};

/** IND-06, IND-07: o parâmetro guardado escolhe a estratégia. */
export function workingCapitalPolicyFor(settings: {
  readonly floorNegativeWorkingCapital: boolean;
}): WorkingCapitalPolicy {
  return settings.floorNegativeWorkingCapital ? FLOOR_AT_ZERO : RAW;
}
