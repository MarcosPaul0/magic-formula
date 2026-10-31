import type { ScreeningParameterDescription } from '@mf/contracts';

import { normalizeDecimal } from './normalize-decimal';

type ParameterValue = ScreeningParameterDescription['defaultValue'] | readonly string[];

function isList(value: ParameterValue): value is readonly string[] {
  return Array.isArray(value);
}

function haveSameItems(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((item) => right.includes(item));
}

/** CFG-08: comparação de tela enquanto o usuário digita. A regra do cálculo continua na API. */
export function differsFromDefault(value: ParameterValue, defaultValue: ParameterValue): boolean {
  if (isList(value)) return !isList(defaultValue) || !haveSameItems(value, defaultValue);
  if (typeof value === 'string' && typeof defaultValue === 'string') {
    return normalizeDecimal(value) !== normalizeDecimal(defaultValue);
  }
  return value !== defaultValue;
}
