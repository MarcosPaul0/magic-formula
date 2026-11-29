import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import { afterEach, describe, expect, it } from 'vitest';

import type { TrancheDto } from '@mf/contracts';

import { aProblem } from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import {
  aPortfolioPlanDto,
  aPosition,
  aRecommendationItem,
  aTrancheDto,
  aTrancheRecommendation,
  portfolioPlanHandler,
  portfolioUrls,
} from '@/test/portfolio-api';
import { renderRoute } from '@/test/render-route';

/** A API do lote em memória: o POST da recomendação troca o que o GET devolve. */
function trancheApi(initial: TrancheDto, recommended: TrancheDto) {
  let current = initial;
  let generated = 0;
  server.use(
    http.get(portfolioUrls.tranche, () => HttpResponse.json(current)),
    http.post(portfolioUrls.recommendation, async () => {
      generated += 1;
      await delay(50);
      current = recommended;
      return HttpResponse.json(current, { status: 201 });
    }),
  );
  return { generatedCount: () => generated };
}

async function openTranche(path = '/carteira/lotes/1') {
  renderRoute(path);
  await screen.findByRole('heading', { level: 1, name: 'Lote 1' });
  return userEvent.setup();
}

const recommendedTranche = aTrancheDto({
  status: 'RECOMMENDED',
  recommendation: aTrancheRecommendation({
    items: [
      aRecommendationItem({ ticker: 'WEGE3', finalPosition: 1 }),
      aRecommendationItem({ ticker: 'VALE3', finalPosition: 2 }),
      aRecommendationItem({ ticker: 'ITUB4', finalPosition: 3 }),
      aRecommendationItem({ ticker: 'PETR4', finalPosition: 4 }),
      aRecommendationItem({ ticker: 'ABEV3', finalPosition: 5 }),
      aRecommendationItem({ ticker: 'BBAS3', finalPosition: 6 }),
    ],
  }),
});

describe('RF-CAR-03 TranchePage', () => {
  afterEach(() => {
    toast.dismiss();
  });

  it('WEB-02 opens the pending tranche from /carteira, generates and exports on the same page', async () => {
    server.use(portfolioPlanHandler(aPortfolioPlanDto()));
    const api = trancheApi(aTrancheDto(), recommendedTranche);
    renderRoute('/carteira');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('link', { name: 'Lote 1' }));
    await screen.findByRole('heading', { level: 1, name: 'Lote 1' });
    await user.click(await screen.findByRole('button', { name: 'Gerar recomendação' }));

    const table = await screen.findByRole('table', { name: 'Recomendação do lote' });
    expect(within(table).getAllByRole('row')).toHaveLength(7);
    expect(api.generatedCount()).toBe(1);
    expect(screen.getByRole('link', { name: 'Exportar CSV' })).toHaveAttribute(
      'href',
      '/api/v1/portfolio-plan/tranches/1/purchases.csv',
    );
    expect(screen.getByRole('link', { name: 'Exportar PDF' })).toHaveAttribute(
      'href',
      '/api/v1/portfolio-plan/tranches/1/purchases.pdf',
    );
    expect(screen.getByRole('link', { name: 'Voltar para a carteira' })).toHaveAttribute(
      'href',
      '/carteira',
    );
  });

  it('WEB-02 disables "Gerar recomendação" while the request is sent, so a double click posts once', async () => {
    const api = trancheApi(aTrancheDto(), recommendedTranche);
    const user = await openTranche();

    const generate = await screen.findByRole('button', { name: 'Gerar recomendação' });
    await user.click(generate);

    expect(generate).toBeDisabled();
    await user.click(generate);
    await screen.findByRole('table', { name: 'Recomendação do lote' });
    expect(api.generatedCount()).toBe(1);
  });

  it('REC-13 offers "Gerar novamente" while the recommendation is not locked', async () => {
    const api = trancheApi(recommendedTranche, recommendedTranche);
    const user = await openTranche();

    await user.click(await screen.findByRole('button', { name: 'Gerar novamente' }));

    await waitFor(() => {
      expect(api.generatedCount()).toBe(1);
    });
  });

  it('REC-13 hides "Gerar novamente" once the recommendation is locked', async () => {
    trancheApi(
      aTrancheDto({ recommendation: aTrancheRecommendation({ isLocked: true }) }),
      aTrancheDto(),
    );
    await openTranche();

    await screen.findByRole('table', { name: 'Recomendação do lote' });
    expect(screen.queryByRole('button', { name: 'Gerar novamente' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Gerar recomendação' })).not.toBeInTheDocument();
  });

  it('REC-12 warns that the tranche is scheduled for a later date when it is generated early', async () => {
    trancheApi(aTrancheDto({ scheduledDate: '2027-01-04', isBeforeScheduledDate: true }), {
      ...recommendedTranche,
      scheduledDate: '2027-01-04',
      isBeforeScheduledDate: true,
    });
    const user = await openTranche();

    await user.click(await screen.findByRole('button', { name: 'Gerar recomendação' }));

    await screen.findByRole('table', { name: 'Recomendação do lote' });
    expect(screen.getByText('O lote 1 está previsto para 04/01/2027 (livro p. 104)')).toBeVisible();
  });

  it('REC-12 shows no warning on or after the scheduled date', async () => {
    trancheApi({ ...recommendedTranche, isBeforeScheduledDate: false }, recommendedTranche);
    await openTranche();

    await screen.findByRole('table', { name: 'Recomendação do lote' });
    expect(screen.queryByText(/está previsto para/)).not.toBeInTheDocument();
  });

  it('REC-09 warns when the ranking had fewer eligible companies than the tranche size', async () => {
    trancheApi(
      aTrancheDto({
        size: 6,
        recommendation: aTrancheRecommendation({
          items: [
            aRecommendationItem({ ticker: 'WEGE3' }),
            aRecommendationItem({ ticker: 'VALE3' }),
            aRecommendationItem({ ticker: 'ITUB4' }),
          ],
        }),
      }),
      aTrancheDto(),
    );
    await openTranche();

    expect(
      await screen.findByText('Só 3 empresas aptas no ranking; o lote fica com 3 ações'),
    ).toBeVisible();
  });

  it('WEB-05 shows a Skeleton while the tranche loads', async () => {
    server.use(
      http.get(portfolioUrls.tranche, async () => {
        await delay(100);
        return HttpResponse.json(aTrancheDto());
      }),
    );
    renderRoute('/carteira/lotes/1');

    expect(await screen.findByRole('status', { name: 'Carregando o lote' })).toBeVisible();
    expect(await screen.findByRole('button', { name: 'Gerar recomendação' })).toBeVisible();
  });

  it('WEB-05 shows the detail of a failed load in a toast', async () => {
    const detail = 'Lote 9 não existe no plano';
    server.use(
      http.get(portfolioUrls.tranche, () =>
        HttpResponse.json(aProblem(404, 'PORTFOLIO_TRANCHE_NOT_FOUND', detail), { status: 404 }),
      ),
    );
    renderRoute('/carteira/lotes/1');

    expect(await screen.findByRole('alert')).toHaveTextContent(detail);
    await waitFor(() => {
      expect(document.querySelector('[data-sonner-toast]')).toHaveTextContent(detail);
    });
  });

  it('WEB-05 shows the detail of a refused generation (REC-11) in a toast', async () => {
    const detail = 'Gere primeiro o lote 1';
    server.use(
      http.get(portfolioUrls.tranche, () => HttpResponse.json(aTrancheDto())),
      http.post(portfolioUrls.recommendation, () =>
        HttpResponse.json(aProblem(409, 'PORTFOLIO_TRANCHE_OUT_OF_ORDER_CONFLICT', detail), {
          status: 409,
        }),
      ),
    );
    const user = await openTranche();

    await user.click(await screen.findByRole('button', { name: 'Gerar recomendação' }));

    await waitFor(() => {
      expect(document.querySelector('[data-sonner-toast]')).toHaveTextContent(detail);
    });
    expect(screen.getByRole('button', { name: 'Gerar recomendação' })).toBeEnabled();
  });

  it('WEB-02 confirms the tranche with the suggested values on the same page (BUY-03)', async () => {
    const purchased = aTrancheDto({
      status: 'PURCHASED',
      recommendation: aTrancheRecommendation({
        isLocked: true,
        items: [aRecommendationItem({ status: 'CONFIRMED' })],
      }),
      positions: [aPosition()],
    });
    let current = aTrancheDto({
      status: 'RECOMMENDED',
      recommendation: aTrancheRecommendation(),
    });
    let confirmations = 0;
    server.use(
      http.get(portfolioUrls.tranche, () => HttpResponse.json(current)),
      http.post(portfolioUrls.confirmSuggested, () => {
        confirmations += 1;
        current = purchased;
        return HttpResponse.json([aPosition()], { status: 201 });
      }),
    );
    const user = await openTranche();

    await user.click(
      await screen.findByRole('button', { name: 'Confirmar lote com os valores sugeridos' }),
    );

    const positions = await screen.findByRole('table', { name: 'Compras confirmadas' });
    expect(within(positions).getByText('WEGE3')).toBeVisible();
    expect(confirmations).toBe(1);
    expect(
      screen.queryByRole('button', { name: 'Confirmar lote com os valores sugeridos' }),
    ).not.toBeInTheDocument();
  });

  it('BUY-01 confirms one recommended stock with the values typed in the dialog', async () => {
    let sentBody: unknown;
    server.use(
      http.get(portfolioUrls.tranche, () =>
        HttpResponse.json(aTrancheDto({ recommendation: aTrancheRecommendation() })),
      ),
      http.post(portfolioUrls.purchases, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json(aPosition(), { status: 201 });
      }),
    );
    const user = await openTranche();

    await user.click(await screen.findByRole('button', { name: 'Confirmar compra de WEGE3' }));
    const dialog = await screen.findByRole('dialog', { name: 'Confirmar compra de WEGE3' });
    await user.clear(within(dialog).getByLabelText('Preço médio (R$)'));
    await user.type(within(dialog).getByLabelText('Preço médio (R$)'), '46.20');
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar compra' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(sentBody).toMatchObject({ ticker: 'WEGE3', quantity: 72, averagePrice: '46.20' });
  });

  it('BUY-04 edits a confirmed purchase with PUT, using the same dialog', async () => {
    let editedId: unknown;
    let sentBody: unknown;
    server.use(
      http.get(portfolioUrls.tranche, () =>
        HttpResponse.json(aTrancheDto({ positions: [aPosition({ id: 'pos-9', quantity: 72 })] })),
      ),
      http.put(portfolioUrls.position, async ({ params, request }) => {
        editedId = params.id;
        sentBody = await request.json();
        return HttpResponse.json(aPosition({ id: 'pos-9', quantity: 70 }));
      }),
    );
    const user = await openTranche();

    await user.click(await screen.findByRole('button', { name: 'Editar compra de WEGE3' }));
    const dialog = await screen.findByRole('dialog', { name: 'Editar compra de WEGE3' });
    await user.clear(within(dialog).getByLabelText('Quantidade'));
    await user.type(within(dialog).getByLabelText('Quantidade'), '70');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar compra' }));

    await waitFor(() => {
      expect(editedId).toBe('pos-9');
    });
    expect(sentBody).toEqual({
      purchaseDate: '2027-01-04',
      quantity: 70,
      averagePrice: '46.16',
      costs: '0',
    });
  });

  it('DEV-01 shows the p. 110 alert and the substitute after "Não comprei"', async () => {
    const recommended = aTrancheDto({
      status: 'RECOMMENDED',
      recommendation: aTrancheRecommendation({ items: [aRecommendationItem({ ticker: 'WEGE3' })] }),
    });
    let current = recommended;
    let skipped: unknown;
    server.use(
      http.get(portfolioUrls.tranche, () => HttpResponse.json(current)),
      http.post(portfolioUrls.notBought, ({ params }) => {
        skipped = params.ticker;
        current = {
          ...recommended,
          recommendation: aTrancheRecommendation({
            items: [aRecommendationItem({ ticker: 'WEGE3', status: 'NOT_BOUGHT' })],
          }),
          substituteOffer: aRecommendationItem({
            ticker: 'VALE3',
            finalPosition: 7,
            substituteFor: 'WEGE3',
          }),
        };
        return HttpResponse.json({ substitute: aRecommendationItem({ ticker: 'VALE3' }) });
      }),
    );
    const user = await openTranche();

    await user.click(await screen.findByRole('button', { name: 'Não comprei WEGE3' }));

    expect(
      await screen.findByText(
        'O livro desaconselha escolher a dedo entre as ações da lista: a maioria parece desfavorecida no momento da compra, e é isso que cria a oportunidade (p. 109–110).',
      ),
    ).toBeVisible();
    expect(skipped).toBe('WEGE3');
    expect(await screen.findByRole('heading', { name: 'Substituta de WEGE3' })).toBeVisible();
    expect(screen.getByText('VALE3')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Usar substituta' })).toBeVisible();
  });

  it('DEV-03 adds the substitute of the skipped ticker with "Usar substituta"', async () => {
    let replaced: unknown;
    server.use(
      http.get(portfolioUrls.tranche, () =>
        HttpResponse.json(
          aTrancheDto({
            recommendation: aTrancheRecommendation({
              items: [aRecommendationItem({ ticker: 'WEGE3', status: 'NOT_BOUGHT' })],
            }),
            substituteOffer: aRecommendationItem({ ticker: 'VALE3', substituteFor: 'WEGE3' }),
          }),
        ),
      ),
      http.post(portfolioUrls.substitute, ({ params }) => {
        replaced = params.ticker;
        return HttpResponse.json(aRecommendationItem({ ticker: 'VALE3', substituteFor: 'WEGE3' }), {
          status: 201,
        });
      }),
    );
    const user = await openTranche();

    await user.click(await screen.findByRole('button', { name: 'Usar substituta' }));

    await waitFor(() => {
      expect(replaced).toBe('WEGE3');
    });
  });

  it('DEV-04 adds an off-list purchase and shows the p. 110 alert', async () => {
    let sentBody: unknown;
    server.use(
      http.get(portfolioUrls.tranche, () =>
        HttpResponse.json(aTrancheDto({ recommendation: aTrancheRecommendation() })),
      ),
      http.post(portfolioUrls.purchases, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json(aPosition({ ticker: 'VALE3', isOffList: true }), {
          status: 201,
        });
      }),
    );
    const user = await openTranche();

    await user.click(
      await screen.findByRole('button', { name: 'Adicionar compra fora da recomendação' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Compra fora da recomendação' });
    await user.type(within(dialog).getByLabelText('Ticker'), 'vale3');
    await user.type(within(dialog).getByLabelText('Quantidade'), '50');
    await user.type(within(dialog).getByLabelText('Preço médio (R$)'), '61.50');
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar compra' }));

    expect(await screen.findByText(/^O livro desaconselha escolher a dedo/)).toBeVisible();
    expect(sentBody).toMatchObject({
      ticker: 'VALE3',
      quantity: 50,
      averagePrice: '61.50',
      costs: '0',
      isOffList: true,
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('DEV-05 shows "<TICKER> não está no ranking deste lote" in the off-list dialog', async () => {
    const detail = 'PETR4 não está no ranking deste lote';
    server.use(
      http.get(portfolioUrls.tranche, () =>
        HttpResponse.json(aTrancheDto({ recommendation: aTrancheRecommendation() })),
      ),
      http.post(portfolioUrls.purchases, () =>
        HttpResponse.json(aProblem(422, 'PORTFOLIO_TICKER_NOT_IN_RANKING', detail), {
          status: 422,
        }),
      ),
    );
    const user = await openTranche();

    await user.click(
      await screen.findByRole('button', { name: 'Adicionar compra fora da recomendação' }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Ticker'), 'PETR4');
    await user.type(within(dialog).getByLabelText('Quantidade'), '10');
    await user.type(within(dialog).getByLabelText('Preço médio (R$)'), '30');
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar compra' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(detail);
    expect(screen.queryByText(/^O livro desaconselha/)).not.toBeInTheDocument();
  });
});
