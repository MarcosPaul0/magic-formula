import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { useCalculateRanking } from './mutations';
import { useRankingSnapshot, useRankingSnapshots } from './queries';

import { createQueryClient } from '@/lib/query-client';
import { server } from '@/test/msw-server';
import { aRankingSnapshot, aRankingSnapshotSummary, rankingUrls } from '@/test/screening-api';

function wrapper({ children }: { readonly children: ReactNode }) {
  return <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>;
}

describe('RF-RNK-03 ranking API hooks', () => {
  it('WEB-01 reads the most recent snapshot from /latest', async () => {
    server.use(
      http.get(rankingUrls.latest, () => HttpResponse.json(aRankingSnapshot({ id: 'recente' }))),
    );

    const { result } = renderHook(() => useRankingSnapshot('latest'), { wrapper });

    await waitFor(() => {
      expect(result.current.data?.id).toBe('recente');
    });
  });

  it('WEB-01 reads the snapshot with the given id', async () => {
    server.use(
      http.get(rankingUrls.snapshot('snapshot-7'), () =>
        HttpResponse.json(aRankingSnapshot({ id: 'snapshot-7', asOf: '2026-09-30' })),
      ),
    );

    const { result } = renderHook(() => useRankingSnapshot('snapshot-7'), { wrapper });

    await waitFor(() => {
      expect(result.current.data?.asOf).toBe('2026-09-30');
    });
  });

  it('WEB-11 lists the snapshots in the order the API sent', async () => {
    const summaries = [
      aRankingSnapshotSummary({ id: 'novo' }),
      aRankingSnapshotSummary({ id: 'antigo' }),
    ];
    server.use(http.get(rankingUrls.snapshots, () => HttpResponse.json(summaries)));

    const { result } = renderHook(() => useRankingSnapshots(), { wrapper });

    await waitFor(() => {
      expect(result.current.data?.map((summary) => summary.id)).toEqual(['novo', 'antigo']);
    });
  });

  it('WEB-12 posts the as-of date and tells a new snapshot (201) apart', async () => {
    let sentBody: unknown;
    server.use(
      http.post(rankingUrls.snapshots, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json(aRankingSnapshot({ id: 'novo' }), { status: 201 });
      }),
    );
    const { result } = renderHook(() => useCalculateRanking(), { wrapper });

    let calculated: Awaited<ReturnType<typeof result.current.mutateAsync>> | undefined;
    await act(async () => {
      calculated = await result.current.mutateAsync({ asOf: '2026-10-30' });
    });

    expect(sentBody).toEqual({ asOf: '2026-10-30' });
    expect(calculated?.snapshot.id).toBe('novo');
    expect(calculated?.isReused).toBe(false);
  });

  it('WEB-12 tells a reused snapshot (200) apart', async () => {
    server.use(
      http.post(rankingUrls.snapshots, () =>
        HttpResponse.json(aRankingSnapshot({ id: 'existente' }), { status: 200 }),
      ),
    );
    const { result } = renderHook(() => useCalculateRanking(), { wrapper });

    let calculated: Awaited<ReturnType<typeof result.current.mutateAsync>> | undefined;
    await act(async () => {
      calculated = await result.current.mutateAsync({});
    });

    expect(calculated?.snapshot.id).toBe('existente');
    expect(calculated?.isReused).toBe(true);
  });
});
