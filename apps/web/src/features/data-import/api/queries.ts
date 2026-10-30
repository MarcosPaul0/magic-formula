import { useQuery } from '@tanstack/react-query';

import { DataStatusResponseSchema } from '@mf/contracts';

import { dataImportKeys } from './query-keys';

import { apiRequest } from '@/lib/api-client';

export const DATA_IMPORTS_URL = '/api/v1/data-imports';

export function useDataStatus() {
  return useQuery({
    queryKey: dataImportKeys.status(),
    queryFn: () => apiRequest(`${DATA_IMPORTS_URL}/status`, DataStatusResponseSchema),
  });
}
