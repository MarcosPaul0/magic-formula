import type {
  ExcludedCompanyDto,
  ExclusionReasonDto,
  ExclusionReasonEntryDto,
} from '@mf/contracts';

export type ReasonOption = {
  readonly reason: ExclusionReasonDto;
  readonly text: string;
  readonly count: number;
};

/** O catálogo dos 12 motivos vem da API (WEB-09), com a contagem derivada da lista recebida. */
export function reasonOptions(
  reasons: readonly ExclusionReasonEntryDto[],
  companies: readonly ExcludedCompanyDto[],
): readonly ReasonOption[] {
  return reasons.map(({ code, text }) => ({
    reason: code,
    text,
    count: companies.filter((company) => company.reasonCode === code).length,
  }));
}
