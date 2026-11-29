import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  type ScreeningParametersResponse,
  ScreeningParametersResponseSchema,
  type UpdateScreeningParametersRequest,
} from '@mf/contracts';

import { SCREENING_PARAMETERS_URL } from './queries';
import { screeningParametersKeys } from './query-keys';

import { apiRequest } from '@/lib/api-client';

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
