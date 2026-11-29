import { useQuery } from '@tanstack/react-query';

import { B3HolidayListSchema, ScreeningParametersResponseSchema } from '@mf/contracts';

import { b3HolidayKeys, screeningParametersKeys } from './query-keys';

import { apiRequest } from '@/lib/api-client';

export const SCREENING_PARAMETERS_URL = '/api/v1/screening-parameters';

/** API-06. */
export function useScreeningParameters() {
  return useQuery({
    queryKey: screeningParametersKeys.all,
    queryFn: () => apiRequest(SCREENING_PARAMETERS_URL, ScreeningParametersResponseSchema),
  });
}

export const B3_HOLIDAYS_URL = '/api/v1/b3-holidays';

/** HOL-02: os feriados de um ano. */
export function useB3Holidays(year: number) {
  return useQuery({
    queryKey: b3HolidayKeys.byYear(year),
    queryFn: () => apiRequest(`${B3_HOLIDAYS_URL}?year=${String(year)}`, B3HolidayListSchema),
  });
}
