import { LocalDate } from '@mf/shared-kernel';

/** Atalho de teste: data literal inválida é bug do próprio teste. */
export function localDate(iso: string): LocalDate {
  const parsed = LocalDate.parse(iso);
  if (!parsed.ok) throw parsed.error;
  return parsed.value;
}
