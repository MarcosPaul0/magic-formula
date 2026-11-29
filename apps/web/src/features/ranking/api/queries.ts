import { useQuery } from '@tanstack/react-query';

import {
  CompanyCalculationSchema,
  PositionHistorySchema,
  RankingComparisonSchema,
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

/** DET-05 e DET-06: a memória de uma empresa no snapshot do id ou no mais recente. */
export function useCompanyCalculation(idOrLatest: string, ticker: string) {
  return useQuery({
    queryKey: rankingKeys.company(idOrLatest, ticker),
    staleTime: idOrLatest === LATEST_SNAPSHOT ? 0 : Infinity,
    queryFn: () =>
      apiRequest(
        `${RANKING_SNAPSHOTS_URL}/${encodeURIComponent(idOrLatest)}/companies/${encodeURIComponent(ticker)}`,
        CompanyCalculationSchema,
      ),
  });
}

/** HIS-01: a posição da empresa em cada snapshot, já ordenada pela API (HIS-03). */
export function usePositionHistory(ticker: string) {
  return useQuery({
    queryKey: rankingKeys.history(ticker),
    queryFn: () =>
      apiRequest(
        `/api/v1/ranked-companies/${encodeURIComponent(ticker)}/history`,
        PositionHistorySchema,
      ),
  });
}

export type ComparisonPair = { readonly fromId: string; readonly toId: string };

/** CMP-07: a comparação vem pronta da API; `null` não chama a API (CMP-05). */
export function useRankingComparison(pair: ComparisonPair | null) {
  const fromId = pair?.fromId ?? '';
  const toId = pair?.toId ?? '';
  return useQuery({
    queryKey: rankingKeys.comparison(fromId, toId),
    enabled: pair !== null,
    // SNP-07: snapshots não mudam, nem a comparação entre dois deles.
    staleTime: Infinity,
    queryFn: () =>
      apiRequest(
        `${RANKING_SNAPSHOTS_URL}/compare?${new URLSearchParams({ from: fromId, to: toId }).toString()}`,
        RankingComparisonSchema,
      ),
  });
}

/** EXP-01 e EXP-02: link de download; a API responde com o arquivo e o nome dele. */
export function rankingExportUrl(snapshotId: string, format: RankingExportFormatDto): string {
  return `${RANKING_SNAPSHOTS_URL}/${encodeURIComponent(snapshotId)}/export?format=${format}`;
}
