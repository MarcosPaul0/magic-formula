import { useMutation } from '@tanstack/react-query';

import { ImportRunStartedResponseSchema } from '@mf/contracts';

import { DATA_IMPORTS_URL } from './queries';

import { apiRequest } from '@/lib/api-client';

/** DL-01; o 409 de DL-02 vira toast com o `detail`. */
export function useStartUpdate() {
  return useMutation({
    mutationFn: () =>
      apiRequest(`${DATA_IMPORTS_URL}/updates`, ImportRunStartedResponseSchema, { method: 'POST' }),
  });
}
