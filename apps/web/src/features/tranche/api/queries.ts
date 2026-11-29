import { useQuery } from '@tanstack/react-query';

import { TrancheSchema } from '@mf/contracts';

import { trancheKeys } from './query-keys';

import { apiRequest } from '@/lib/api-client';

const TRANCHES_URL = '/api/v1/portfolio-plan/tranches';

export function trancheUrl(trancheNumber: number): string {
  return `${TRANCHES_URL}/${String(trancheNumber)}`;
}

export type TranchePurchasesFormat = 'csv' | 'pdf';

/** EXP-01 e EXP-03: link de download; a API responde com o arquivo e o nome dele. */
export function tranchePurchasesExportUrl(
  trancheNumber: number,
  format: TranchePurchasesFormat,
): string {
  return `${trancheUrl(trancheNumber)}/purchases.${format}`;
}

/** RF-CAR-03: o lote, com a recomendação e a substituta oferecida (`null` quando não há). */
export function useTranche(trancheNumber: number) {
  return useQuery({
    queryKey: trancheKeys.byNumber(trancheNumber),
    queryFn: () => apiRequest(trancheUrl(trancheNumber), TrancheSchema),
  });
}
