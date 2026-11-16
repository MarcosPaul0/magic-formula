const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});
const instantDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});
const integerFormatter = new Intl.NumberFormat('pt-BR');
const moneyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const percentFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function isDecimalLiteral(value: string): value is `${number}` {
  return /^-?\d+(\.\d+)?$/.test(value);
}

/** O `Intl` recebe a string do decimal e formata sem passar por `number`. */
function formatDecimal(formatter: Intl.NumberFormat, value: string): string {
  return isDecimalLiteral(value) ? formatter.format(value) : value;
}

/** Data de negócio `YYYY-MM-DD` em `DD/MM/AAAA`, sem passar por `Date` (e por fuso). */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day ?? ''}/${month ?? ''}/${year ?? ''}`;
}

/** O dia local do navegador em `YYYY-MM-DD`, o valor de um `<input type="date">`. */
export function formatIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${String(date.getFullYear())}-${month}-${day}`;
}

/** Instante técnico, como `importedAt`, no fuso da B3. */
export function formatDateTime(isoInstant: string): string {
  return dateTimeFormatter.format(new Date(isoInstant));
}

/** O dia de um instante técnico, como o `createdAt` de um snapshot, no fuso da B3. */
export function formatDateOfInstant(isoInstant: string): string {
  return instantDateFormatter.format(new Date(isoInstant));
}

export function formatInteger(value: number): string {
  return integerFormatter.format(value);
}

/** Quantidade decimal da API, como ações em circulação (`"4196317270"`), em `4.196.317.270`. */
export function formatQuantity(value: string): string {
  return formatDecimal(integerFormatter, value);
}

/** Decimal da API (`"1234.5"`) em `R$ 1.234,50`. */
export function formatMoney(value: string): string {
  return formatDecimal(moneyFormatter, value);
}

/** Fração da API (`"0.1667"`) em `16,67%`. */
export function formatPercent(value: string): string {
  return formatDecimal(percentFormatter, value);
}
