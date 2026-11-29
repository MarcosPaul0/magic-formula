import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  type EditPurchaseRequest,
  NotBoughtResponseSchema,
  type OffListPurchaseRequest,
  PositionListSchema,
  PositionSchema,
  type PurchaseRequest,
  RecommendationItemSchema,
  TrancheSchema,
} from '@mf/contracts';

import { trancheUrl } from './queries';
import { PORTFOLIO_PLAN_KEY, trancheKeys } from './query-keys';

import { apiRequest } from '@/lib/api-client';

const POSITIONS_URL = '/api/v1/portfolio-plan/positions';

function postJson(body: unknown): RequestInit {
  return {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  };
}

/** Depois de qualquer alteração, o lote e a carteira (`/carteira`) são relidos. */
function useRefreshTranche(trancheNumber: number) {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: trancheKeys.byNumber(trancheNumber) }),
      queryClient.invalidateQueries({ queryKey: PORTFOLIO_PLAN_KEY }),
    ]);
  };
}

/** REC-01 e REC-13: o 409 (REC-11) e o 422 (REC-10) vão para o toast global com o `detail`. */
export function useGenerateRecommendation(trancheNumber: number) {
  const refresh = useRefreshTranche(trancheNumber);
  return useMutation({
    mutationFn: () =>
      apiRequest(`${trancheUrl(trancheNumber)}/recommendation`, TrancheSchema, { method: 'POST' }),
    onSuccess: refresh,
  });
}

/** BUY-01: o diálogo mostra o 422 (BUY-05) e o 409 (BUY-08). */
export function useConfirmPurchase(trancheNumber: number) {
  const refresh = useRefreshTranche(trancheNumber);
  return useMutation({
    meta: { isErrorShownOnScreen: true },
    mutationFn: (request: PurchaseRequest) =>
      apiRequest(`${trancheUrl(trancheNumber)}/purchases`, PositionSchema, postJson(request)),
    onSuccess: refresh,
  });
}

/** DEV-04: o diálogo mostra o 422 de DEV-05. */
export function useAddOffListPurchase(trancheNumber: number) {
  const refresh = useRefreshTranche(trancheNumber);
  return useMutation({
    meta: { isErrorShownOnScreen: true },
    mutationFn: (request: Omit<OffListPurchaseRequest, 'isOffList'>) =>
      apiRequest(
        `${trancheUrl(trancheNumber)}/purchases`,
        PositionSchema,
        postJson({ ...request, isOffList: true }),
      ),
    onSuccess: refresh,
  });
}

/** BUY-03: "Confirmar lote com os valores sugeridos". */
export function useConfirmSuggested(trancheNumber: number) {
  const refresh = useRefreshTranche(trancheNumber);
  return useMutation({
    mutationFn: () =>
      apiRequest(`${trancheUrl(trancheNumber)}/purchases/confirm-suggested`, PositionListSchema, {
        method: 'POST',
      }),
    onSuccess: refresh,
  });
}

type EditPurchaseInput = { readonly positionId: string; readonly request: EditPurchaseRequest };

/** BUY-04: o diálogo mostra o 422 de BUY-05. */
export function useEditPurchase(trancheNumber: number) {
  const refresh = useRefreshTranche(trancheNumber);
  return useMutation({
    meta: { isErrorShownOnScreen: true },
    mutationFn: ({ positionId, request }: EditPurchaseInput) =>
      apiRequest(`${POSITIONS_URL}/${encodeURIComponent(positionId)}`, PositionSchema, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(request),
      }),
    onSuccess: refresh,
  });
}

function itemUrl(trancheNumber: number, ticker: string, action: string): string {
  return `${trancheUrl(trancheNumber)}/items/${encodeURIComponent(ticker)}/${action}`;
}

/** DEV-01 e DEV-02: registra o desvio e devolve a substituta oferecida. */
export function useMarkNotBought(trancheNumber: number) {
  const refresh = useRefreshTranche(trancheNumber);
  return useMutation({
    mutationFn: (ticker: string) =>
      apiRequest(itemUrl(trancheNumber, ticker, 'not-bought'), NotBoughtResponseSchema, {
        method: 'POST',
      }),
    onSuccess: refresh,
  });
}

/** DEV-03: "Usar substituta" no lugar do ticker marcado "Não comprei". */
export function useAcceptSubstitute(trancheNumber: number) {
  const refresh = useRefreshTranche(trancheNumber);
  return useMutation({
    mutationFn: (skippedTicker: string) =>
      apiRequest(itemUrl(trancheNumber, skippedTicker, 'substitute'), RecommendationItemSchema, {
        method: 'POST',
      }),
    onSuccess: refresh,
  });
}
