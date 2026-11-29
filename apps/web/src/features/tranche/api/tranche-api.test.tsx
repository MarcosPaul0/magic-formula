import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import {
  useAcceptSubstitute,
  useAddOffListPurchase,
  useConfirmPurchase,
  useConfirmSuggested,
  useEditPurchase,
  useGenerateRecommendation,
  useMarkNotBought,
} from './mutations';
import { tranchePurchasesExportUrl, useTranche } from './queries';
import { PORTFOLIO_PLAN_KEY, trancheKeys } from './query-keys';

import { createQueryClient } from '@/lib/query-client';
import { aProblem } from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import {
  aPortfolioPlanDto,
  aPosition,
  aRecommendationItem,
  aTrancheDto,
  aTrancheRecommendation,
  portfolioUrls,
  trancheHandler,
} from '@/test/portfolio-api';

const purchaseValues = {
  purchaseDate: '2026-11-16',
  quantity: 72,
  averagePrice: '46.16',
  costs: '0',
};

function setup() {
  const queryClient = createQueryClient();
  // A carteira e o lote já estão em cache, como depois de abrir `/carteira` e o lote 1.
  queryClient.setQueryData(PORTFOLIO_PLAN_KEY, aPortfolioPlanDto());
  queryClient.setQueryData(trancheKeys.byNumber(1), aTrancheDto());
  function wrapper({ children }: { readonly children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return { queryClient, wrapper };
}

function expectRefreshed(queryClient: QueryClient) {
  expect(queryClient.getQueryState(trancheKeys.byNumber(1))?.isInvalidated).toBe(true);
  expect(queryClient.getQueryState(PORTFOLIO_PLAN_KEY)?.isInvalidated).toBe(true);
}

describe('RF-CAR-03 tranche API hooks', () => {
  it('reads the tranche of the number asked', async () => {
    let askedNumber: unknown;
    server.use(
      http.get(portfolioUrls.tranche, ({ params }) => {
        askedNumber = params.n;
        return HttpResponse.json(aTrancheDto({ number: 2 }));
      }),
    );
    const { wrapper } = setup();

    const { result } = renderHook(() => useTranche(2), { wrapper });

    await waitFor(() => {
      expect(result.current.data?.number).toBe(2);
    });
    expect(askedNumber).toBe('2');
  });

  it('points the exports at the CSV and PDF of the tranche', () => {
    expect(tranchePurchasesExportUrl(3, 'csv')).toBe(
      '/api/v1/portfolio-plan/tranches/3/purchases.csv',
    );
    expect(tranchePurchasesExportUrl(3, 'pdf')).toBe(
      '/api/v1/portfolio-plan/tranches/3/purchases.pdf',
    );
  });

  it('REC-01 generates the recommendation and refreshes the tranche and the portfolio', async () => {
    let posted = 0;
    server.use(
      trancheHandler(),
      http.post(portfolioUrls.recommendation, () => {
        posted += 1;
        return HttpResponse.json(aTrancheDto({ recommendation: aTrancheRecommendation() }), {
          status: 201,
        });
      }),
    );
    const { queryClient, wrapper } = setup();
    const { result } = renderHook(() => useGenerateRecommendation(1), { wrapper });

    await act(async () => {
      await result.current.mutateAsync();
    });

    expect(posted).toBe(1);
    expectRefreshed(queryClient);
  });

  it('BUY-01 posts the purchase of a recommended ticker and refreshes', async () => {
    let sentBody: unknown;
    server.use(
      http.post(portfolioUrls.purchases, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json(aPosition(), { status: 201 });
      }),
    );
    const { queryClient, wrapper } = setup();
    const { result } = renderHook(() => useConfirmPurchase(1), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ ticker: 'WEGE3', ...purchaseValues });
    });

    expect(sentBody).toEqual({ ticker: 'WEGE3', ...purchaseValues });
    expectRefreshed(queryClient);
  });

  it('DEV-04 posts an off-list purchase with isOffList', async () => {
    let sentBody: unknown;
    server.use(
      http.post(portfolioUrls.purchases, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json(aPosition({ ticker: 'VALE3', isOffList: true }), {
          status: 201,
        });
      }),
    );
    const { queryClient, wrapper } = setup();
    const { result } = renderHook(() => useAddOffListPurchase(1), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ ticker: 'VALE3', ...purchaseValues });
    });

    expect(sentBody).toEqual({ ticker: 'VALE3', ...purchaseValues, isOffList: true });
    expectRefreshed(queryClient);
  });

  it('DEV-05 keeps the 422 detail of an off-list ticker as the error message', async () => {
    const detail = 'PETR4 não está no ranking deste lote';
    server.use(
      http.post(portfolioUrls.purchases, () =>
        HttpResponse.json(aProblem(422, 'PORTFOLIO_TICKER_NOT_IN_RANKING', detail), {
          status: 422,
        }),
      ),
    );
    const { wrapper } = setup();
    const { result } = renderHook(() => useAddOffListPurchase(1), { wrapper });

    await act(async () => {
      await result.current
        .mutateAsync({ ticker: 'PETR4', ...purchaseValues })
        .catch(() => undefined);
    });

    await waitFor(() => {
      expect(result.current.error?.message).toBe(detail);
    });
  });

  it('BUY-03 confirms the tranche with the suggested values and refreshes', async () => {
    server.use(
      http.post(portfolioUrls.confirmSuggested, () =>
        HttpResponse.json([aPosition(), aPosition({ id: 'position-2', ticker: 'VALE3' })], {
          status: 201,
        }),
      ),
    );
    const { queryClient, wrapper } = setup();
    const { result } = renderHook(() => useConfirmSuggested(1), { wrapper });

    let positions: Awaited<ReturnType<typeof result.current.mutateAsync>> | undefined;
    await act(async () => {
      positions = await result.current.mutateAsync();
    });

    expect(positions?.map((position) => position.ticker)).toEqual(['WEGE3', 'VALE3']);
    expectRefreshed(queryClient);
  });

  it('BUY-04 puts the edited values on the position and refreshes', async () => {
    let editedId: unknown;
    let sentBody: unknown;
    server.use(
      http.put(portfolioUrls.position, async ({ params, request }) => {
        editedId = params.id;
        sentBody = await request.json();
        return HttpResponse.json(aPosition({ quantity: 70 }));
      }),
    );
    const { queryClient, wrapper } = setup();
    const { result } = renderHook(() => useEditPurchase(1), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        positionId: 'position-1',
        request: { ...purchaseValues, quantity: 70 },
      });
    });

    expect(editedId).toBe('position-1');
    expect(sentBody).toEqual({ ...purchaseValues, quantity: 70 });
    expectRefreshed(queryClient);
  });

  it('DEV-02 marks a ticker as not bought and returns the substitute offered', async () => {
    let skipped: unknown;
    server.use(
      http.post(portfolioUrls.notBought, ({ params }) => {
        skipped = params.ticker;
        return HttpResponse.json({ substitute: aRecommendationItem({ ticker: 'VALE3' }) });
      }),
    );
    const { queryClient, wrapper } = setup();
    const { result } = renderHook(() => useMarkNotBought(1), { wrapper });

    let response: Awaited<ReturnType<typeof result.current.mutateAsync>> | undefined;
    await act(async () => {
      response = await result.current.mutateAsync('WEGE3');
    });

    expect(skipped).toBe('WEGE3');
    expect(response?.substitute?.ticker).toBe('VALE3');
    expectRefreshed(queryClient);
  });

  it('DEV-03 accepts the substitute of the skipped ticker and refreshes', async () => {
    let skipped: unknown;
    server.use(
      http.post(portfolioUrls.substitute, ({ params }) => {
        skipped = params.ticker;
        return HttpResponse.json(aRecommendationItem({ ticker: 'VALE3', substituteFor: 'WEGE3' }), {
          status: 201,
        });
      }),
    );
    const { queryClient, wrapper } = setup();
    const { result } = renderHook(() => useAcceptSubstitute(1), { wrapper });

    let item: Awaited<ReturnType<typeof result.current.mutateAsync>> | undefined;
    await act(async () => {
      item = await result.current.mutateAsync('WEGE3');
    });

    expect(skipped).toBe('WEGE3');
    expect(item?.substituteFor).toBe('WEGE3');
    expectRefreshed(queryClient);
  });
});
