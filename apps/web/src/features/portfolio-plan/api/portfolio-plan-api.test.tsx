import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import type { CreatePortfolioPlanRequest } from '@mf/contracts';

import { useCreatePortfolioPlan, useDeletePortfolioPlan } from './mutations';
import { usePortfolioPlan } from './queries';

import { createQueryClient } from '@/lib/query-client';
import { aProblem } from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import { aPortfolioPlanDto, portfolioPlanHandler, portfolioUrls } from '@/test/portfolio-api';

function wrapper({ children }: { readonly children: ReactNode }) {
  return <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>;
}

const aCreateRequest: CreatePortfolioPlanRequest = {
  totalCapital: '100000',
  targetPortfolioSize: 30,
  trancheIntervalMonths: 2,
  startDate: '2027-01-04',
  taxRegime: 'BR',
  additionalContributionPerReplacement: '0',
  keepIfStillTopRanked: true,
  allowFractionalShares: true,
  isAcknowledged: true,
};

describe('RF-CAR-01 portfolio plan API hooks', () => {
  it('reads the plan from the API', async () => {
    server.use(portfolioPlanHandler(aPortfolioPlanDto({ id: 'plano-7' })));

    const { result } = renderHook(() => usePortfolioPlan(), { wrapper });

    await waitFor(() => {
      expect(result.current.data?.id).toBe('plano-7');
    });
  });

  it('PLN-14 reads the 404 PORTFOLIO_PLAN_NOT_FOUND as "no plan"', async () => {
    server.use(portfolioPlanHandler());

    const { result } = renderHook(() => usePortfolioPlan(), { wrapper });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(result.current.data).toBeNull();
  });

  it('keeps any other failure as an error with the detail', async () => {
    server.use(
      http.get(portfolioUrls.plan, () =>
        HttpResponse.json(aProblem(500, 'INTERNAL', 'Falha inesperada.'), { status: 500 }),
      ),
    );

    const { result } = renderHook(() => usePortfolioPlan(), { wrapper });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.error?.message).toBe('Falha inesperada.');
  });

  it('posts the plan request and returns the created plan', async () => {
    let sentBody: unknown;
    server.use(
      http.post(portfolioUrls.plan, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json(aPortfolioPlanDto({ id: 'novo' }), { status: 201 });
      }),
    );
    const { result } = renderHook(() => useCreatePortfolioPlan(), { wrapper });

    let created: Awaited<ReturnType<typeof result.current.mutateAsync>> | undefined;
    await act(async () => {
      created = await result.current.mutateAsync(aCreateRequest);
    });

    expect(sentBody).toEqual(aCreateRequest);
    expect(created?.id).toBe('novo');
  });

  it('PLN-12 deletes the plan and leaves the plan query without a plan', async () => {
    let isDeleted = false;
    server.use(
      portfolioPlanHandler(aPortfolioPlanDto()),
      http.delete(portfolioUrls.plan, () => {
        isDeleted = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { result } = renderHook(
      () => ({ plan: usePortfolioPlan(), remove: useDeletePortfolioPlan() }),
      {
        wrapper,
      },
    );
    await waitFor(() => {
      expect(result.current.plan.data?.id).toBe('plan-1');
    });

    await act(async () => {
      await result.current.remove.mutateAsync();
    });

    expect(isDeleted).toBe(true);
    await waitFor(() => {
      expect(result.current.plan.data).toBeNull();
    });
  });
});
