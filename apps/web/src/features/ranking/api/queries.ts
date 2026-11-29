import { useQuery } from '@tanstack/react-query';

import { UniverseResponseSchema } from '@mf/contracts';

import { universeKeys } from './query-keys';

import { apiRequest } from '@/lib/api-client';

const UNIVERSE_URL = '/api/v1/universe';

/** API-01 e API-02: sem `asOf`, a API usa o último pregão importado. */
export function useUniverse(asOf: string | undefined) {
  const query = asOf === undefined ? '' : `?asOf=${asOf}`;
  return useQuery({
    queryKey: universeKeys.byAsOf(asOf),
    queryFn: () => apiRequest(`${UNIVERSE_URL}${query}`, UniverseResponseSchema),
  });
}
