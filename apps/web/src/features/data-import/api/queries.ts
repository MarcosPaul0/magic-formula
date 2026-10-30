import { useQuery } from '@tanstack/react-query';

import { DataStatusResponseSchema, ImportRunResponseSchema } from '@mf/contracts';

import { dataImportKeys } from './query-keys';

import { apiRequest } from '@/lib/api-client';

export const DATA_IMPORTS_URL = '/api/v1/data-imports';

const RUN_POLL_INTERVAL_MS = 2_000;

export function useDataStatus() {
  return useQuery({
    queryKey: dataImportKeys.status(),
    queryFn: () => apiRequest(`${DATA_IMPORTS_URL}/status`, DataStatusResponseSchema),
  });
}

/** REG-08: consulta a cada 2 segundos enquanto a execução roda. */
export function useImportRun(runId: string | undefined) {
  return useQuery({
    queryKey: dataImportKeys.run(runId ?? ''),
    queryFn: () => apiRequest(`${DATA_IMPORTS_URL}/runs/${runId ?? ''}`, ImportRunResponseSchema),
    enabled: runId !== undefined,
    refetchInterval: (query) =>
      query.state.data?.status === 'RUNNING' ? RUN_POLL_INTERVAL_MS : false,
  });
}
