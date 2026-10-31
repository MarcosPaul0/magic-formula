import type { ExcludedCompanyDto, ExclusionReasonDto } from '@mf/contracts';

export const ALL_REASONS = 'all';

export type ReasonFilter = ExclusionReasonDto | typeof ALL_REASONS;

/** WEB-04: filtro de tela sobre a lista já recebida; a regra da exclusão é da API. */
export function filterByReason(
  companies: readonly ExcludedCompanyDto[],
  filter: ReasonFilter,
): readonly ExcludedCompanyDto[] {
  if (filter === ALL_REASONS) return companies;
  return companies.filter((company) => company.reasonCode === filter);
}
