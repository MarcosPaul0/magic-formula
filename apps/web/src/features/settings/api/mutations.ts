import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  type AddB3HolidayRequest,
  B3HolidaySchema,
  type ScreeningParametersResponse,
  ScreeningParametersResponseSchema,
  type UpdateScreeningParametersRequest,
} from '@mf/contracts';

import { B3_HOLIDAYS_URL, SCREENING_PARAMETERS_URL } from './queries';
import { b3HolidayKeys, PORTFOLIO_PLAN_KEY, screeningParametersKeys } from './query-keys';

import { apiRequest, apiSend } from '@/lib/api-client';

function useRememberParameters() {
  const queryClient = useQueryClient();
  return (parameters: ScreeningParametersResponse) => {
    queryClient.setQueryData(screeningParametersKeys.all, parameters);
  };
}

/** API-07; o 422 de CFG-03 aparece no formulário, com o `detail`. */
export function useSaveScreeningParameters() {
  const rememberParameters = useRememberParameters();
  return useMutation({
    meta: { isErrorShownOnScreen: true },
    mutationFn: (values: UpdateScreeningParametersRequest) =>
      apiRequest(SCREENING_PARAMETERS_URL, ScreeningParametersResponseSchema, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(values),
      }),
    onSuccess: rememberParameters,
  });
}

/** API-08. */
export function useRestoreScreeningParameters() {
  const rememberParameters = useRememberParameters();
  return useMutation({
    meta: { isErrorShownOnScreen: true },
    mutationFn: () =>
      apiRequest(
        `${SCREENING_PARAMETERS_URL}/restore-defaults`,
        ScreeningParametersResponseSchema,
        {
          method: 'POST',
        },
      ),
    onSuccess: rememberParameters,
  });
}

/** HOL-06: a lista de feriados e as datas dos lotes pendentes são relidas. */
function useRefreshHolidays() {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: b3HolidayKeys.all }),
      queryClient.invalidateQueries({ queryKey: PORTFOLIO_PLAN_KEY }),
    ]);
  };
}

/** HOL-02; o 409 (HOL-04) e o 422 (HOL-05) vão para o toast global com o `detail`. */
export function useAddB3Holiday() {
  const refresh = useRefreshHolidays();
  return useMutation({
    mutationFn: (request: AddB3HolidayRequest) =>
      apiRequest(B3_HOLIDAYS_URL, B3HolidaySchema, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(request),
      }),
    onSuccess: refresh,
  });
}

/** HOL-03. */
export function useRemoveB3Holiday() {
  const refresh = useRefreshHolidays();
  return useMutation({
    mutationFn: (date: string) =>
      apiSend(`${B3_HOLIDAYS_URL}/${encodeURIComponent(date)}`, { method: 'DELETE' }),
    onSuccess: refresh,
  });
}
