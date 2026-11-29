import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  type CalculateRankingRequest,
  type RankingSnapshotDto,
  RankingSnapshotSchema,
} from '@mf/contracts';

import { LATEST_SNAPSHOT, RANKING_SNAPSHOTS_URL } from './queries';
import { rankingKeys } from './query-keys';

import { apiRequestWithStatus } from '@/lib/api-client';

const HTTP_OK = 200;

export type CalculatedRanking = {
  readonly snapshot: RankingSnapshotDto;
  /** SNP-05: 200 devolve um snapshot que já existia; 201, um novo (SNP-06). */
  readonly isReused: boolean;
};

async function calculateRanking(request: CalculateRankingRequest): Promise<CalculatedRanking> {
  const response = await apiRequestWithStatus(RANKING_SNAPSHOTS_URL, RankingSnapshotSchema, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request),
  });
  return { snapshot: response.body, isReused: response.status === HTTP_OK };
}

/** WEB-12; o erro vai para o toast global com o `detail` (WEB-14). */
export function useCalculateRanking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: calculateRanking,
    onSuccess: async ({ snapshot }) => {
      queryClient.setQueryData(rankingKeys.snapshot(snapshot.id), snapshot);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: rankingKeys.list() }),
        queryClient.invalidateQueries({ queryKey: rankingKeys.snapshot(LATEST_SNAPSHOT) }),
      ]);
    },
  });
}
