import { useMutation, useQueryClient } from '@tanstack/react-query';

import { type CreatePortfolioPlanRequest, PortfolioPlanSchema } from '@mf/contracts';

import { PORTFOLIO_PLAN_URL } from './queries';
import { portfolioPlanKeys } from './query-keys';

import { apiRequest, apiSend } from '@/lib/api-client';

/** RF-CAR-01; o formulário mostra o 422 no campo ou num toast (PLN-03 a PLN-06, PLN-11). */
export function useCreatePortfolioPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { isErrorShownOnScreen: true },
    mutationFn: (request: CreatePortfolioPlanRequest) =>
      apiRequest(PORTFOLIO_PLAN_URL, PortfolioPlanSchema, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(request),
      }),
    onSuccess: (plan) => {
      queryClient.setQueryData(portfolioPlanKeys.plan, plan);
    },
  });
}

/** PLN-12; o 409 de PLN-13 vai para o toast global com o `detail`. */
export function useDeletePortfolioPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiSend(PORTFOLIO_PLAN_URL, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.setQueryData(portfolioPlanKeys.plan, null);
    },
  });
}
