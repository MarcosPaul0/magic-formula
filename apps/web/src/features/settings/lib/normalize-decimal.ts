/** `"1000000.00"` e `"1000000"` são o mesmo valor: a tela compara a forma canônica, sem `number`. */
export function normalizeDecimal(value: string): string {
  const isNegative = value.startsWith('-');
  const [integerPart = '', fractionPart = ''] = value.replace(/^-/, '').split('.');
  const integer = integerPart.replace(/^0+(?=\d)/, '');
  const fraction = fractionPart.replace(/0+$/, '');
  const magnitude = fraction === '' ? integer : `${integer}.${fraction}`;
  return isNegative && magnitude !== '0' ? `-${magnitude}` : magnitude;
}
