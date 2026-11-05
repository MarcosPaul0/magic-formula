import { useQuery } from '@tanstack/react-query';

import {
  type RankingExportFormatDto,
  RankingSnapshotListSchema,
  RankingSnapshotSchema,
  UniverseResponseSchema,
} from '@mf/contracts';

import { rankingKeys, universeKeys } from './query-keys';

import { apiRequest } from '@/lib/api-client';

const UNIVERSE_URL = '/api/v1/universe';
export const RANKING_SNAPSHOTS_URL = '/api/v1/ranking-snapshots';
export const LATEST_SNAPSHOT = 'latest';

/** API-01 e API-02: sem `asOf`, a API usa o último pregão importado. */
export function useUniverse(asOf: string | undefined) {
  const query = asOf === undefined ? '' : `?asOf=${asOf}`;
  return useQuery({
    queryKey: universeKeys.byAsOf(asOf),
    queryFn: () => apiRequest(`${UNIVERSE_URL}${query}`, UniverseResponseSchema),
  });
}

/** SNP-12: do mais recente para o mais antigo. */
export function useRankingSnapshots() {
  return useQuery({
    queryKey: rankingKeys.list(),
    queryFn: () => apiRequest(RANKING_SNAPSHOTS_URL, RankingSnapshotListSchema),
  });
}

/** WEB-01: um snapshot pelo id ou o mais recente (`latest`). */
export function useRankingSnapshot(idOrLatest: string) {
  return useQuery({
    queryKey: rankingKeys.snapshot(idOrLatest),
    // SNP-07: um snapshot pelo id nunca muda; só o `latest` pode apontar para outro.
    staleTime: idOrLatest === LATEST_SNAPSHOT ? 0 : Infinity,
    queryFn: () =>
      apiRequest(
        `${RANKING_SNAPSHOTS_URL}/${encodeURIComponent(idOrLatest)}`,
        RankingSnapshotSchema,
      ),
  });
}

/** EXP-01 e EXP-02: link de download; a API responde com o arquivo e o nome dele. */
export function rankingExportUrl(snapshotId: string, format: RankingExportFormatDto): string {
  return `${RANKING_SNAPSHOTS_URL}/${encodeURIComponent(snapshotId)}/export?format=${format}`;
}
