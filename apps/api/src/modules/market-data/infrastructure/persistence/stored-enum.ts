/** O banco é só nosso: valor fora da lista é dado corrompido, e não erro esperado. */
export function storedEnum<TValue extends string>(
  value: string,
  allowed: readonly TValue[],
): TValue {
  const match = allowed.find((candidate) => candidate === value);
  if (match === undefined) throw new RangeError(`Valor desconhecido na base: ${value}`);
  return match;
}

export const IMPORT_SOURCES = [
  'CVM_COMPANIES',
  'CVM_TICKERS',
  'CVM_QUARTERLY',
  'CVM_ANNUAL',
  'B3_QUOTES',
  'B3_IBOVESPA',
  'B3_SECTORS',
  'BCB_CDI',
] as const;
