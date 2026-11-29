import { useQuery } from '@tanstack/react-query';

import { type PortfolioPlanDto, PortfolioPlanSchema } from '@mf/contracts';

import { portfolioPlanKeys } from './query-keys';

import { ApiError, apiRequest } from '@/lib/api-client';

export const PORTFOLIO_PLAN_URL = '/api/v1/portfolio-plan';
const PLAN_NOT_FOUND_CODE = 'PORTFOLIO_PLAN_NOT_FOUND';

function isNoPlanYet(error: unknown): boolean {
  return error instanceof ApiError && error.problem?.code === PLAN_NOT_FOUND_CODE;
}

async function fetchPortfolioPlan(): Promise<PortfolioPlanDto | null> {
  try {
    return await apiRequest(PORTFOLIO_PLAN_URL, PortfolioPlanSchema);
  } catch (error) {
    // PLN-14: o 404 de "nenhum plano" é um estado da tela, não uma falha.
    if (isNoPlanYet(error)) return null;
    throw error;
  }
}

/** RF-CAR-01: o plano de carteira, ou `null` quando ainda não existe. */
export function usePortfolioPlan() {
  return useQuery({ queryKey: portfolioPlanKeys.plan, queryFn: fetchPortfolioPlan });
}
