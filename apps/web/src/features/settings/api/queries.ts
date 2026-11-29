import { useQuery } from '@tanstack/react-query';

import { ScreeningParametersResponseSchema } from '@mf/contracts';

import { screeningParametersKeys } from './query-keys';

import { apiRequest } from '@/lib/api-client';

export const SCREENING_PARAMETERS_URL = '/api/v1/screening-parameters';

/** API-06. */
export function useScreeningParameters() {
  return useQuery({
    queryKey: screeningParametersKeys.all,
    queryFn: () => apiRequest(SCREENING_PARAMETERS_URL, ScreeningParametersResponseSchema),
  });
}
