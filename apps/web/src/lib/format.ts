const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});
const integerFormatter = new Intl.NumberFormat('pt-BR');

/** Data de negócio `YYYY-MM-DD` em `DD/MM/AAAA`, sem passar por `Date` (e por fuso). */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day ?? ''}/${month ?? ''}/${year ?? ''}`;
}

/** Instante técnico, como `importedAt`, no fuso da B3. */
export function formatDateTime(isoInstant: string): string {
  return dateTimeFormatter.format(new Date(isoInstant));
}

export function formatInteger(value: number): string {
  return integerFormatter.format(value);
}
