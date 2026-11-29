import { type Clock, LocalDate } from '@mf/shared-kernel';

/** [Adaptação B3] A data de negócio segue o pregão da B3, no fuso de São Paulo. */
const B3_TIME_ZONE = 'America/Sao_Paulo';

// en-CA formata a data como YYYY-MM-DD, o formato ISO que LocalDate.parse espera.
const isoDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: B3_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Data de negócio de um instante técnico, como `importedAt`. */
export function businessDateOf(instant: Date): LocalDate {
  const iso = isoDateFormatter.format(instant);
  const parsed = LocalDate.parse(iso);
  if (!parsed.ok) throw new Error(`Data do relógio do sistema fora do formato ISO: ${iso}`);
  return parsed.value;
}

export class SystemClock implements Clock {
  constructor(private readonly currentInstant: () => Date = () => new Date()) {}

  now(): Date {
    return this.currentInstant();
  }

  today(): LocalDate {
    return businessDateOf(this.currentInstant());
  }
}
