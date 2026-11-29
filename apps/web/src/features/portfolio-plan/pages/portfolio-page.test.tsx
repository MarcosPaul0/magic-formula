import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import { afterEach, describe, expect, it } from 'vitest';

import type { PortfolioPlanDto } from '@mf/contracts';

import { aProblem } from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import {
  aPortfolioPlanDto,
  aPosition,
  b3HolidaysHandler,
  portfolioPlanHandler,
  portfolioUrls,
} from '@/test/portfolio-api';
import { renderRoute } from '@/test/render-route';
import { screeningUrls, someParameters } from '@/test/screening-api';

async function openPortfolio(plan?: PortfolioPlanDto) {
  server.use(portfolioPlanHandler(plan));
  renderRoute('/carteira');
  await screen.findByRole('heading', { level: 1, name: 'Carteira' });
  return userEvent.setup();
}

describe('RF-CAR-01 PortfolioPage', () => {
  // Os toasts do sonner vivem no módulo e passariam para o próximo teste.
  afterEach(() => {
    toast.dismiss();
  });

  it('PLN-14 shows "Nenhum plano criado" and "Criar plano" opens /carteira/novo-plano', async () => {
    const user = await openPortfolio();

    expect(await screen.findByText('Nenhum plano criado')).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Criar plano' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Novo plano' })).toBeVisible();
  });

  it('DEV-06 shows "Desvios do plano: N" with the number of registered deviations', async () => {
    await openPortfolio(aPortfolioPlanDto({ deviationCount: 2 }));

    expect(await screen.findByText('Desvios do plano: 2')).toBeVisible();
  });

  it('DEV-06 shows "Desvios do plano: 0" for a plan followed to the letter', async () => {
    await openPortfolio(aPortfolioPlanDto({ deviationCount: 0 }));

    expect(await screen.findByText('Desvios do plano: 0')).toBeVisible();
  });

  it('HOL-07 warns about each year without holidays and links to /configuracoes', async () => {
    server.use(
      b3HolidaysHandler(),
      http.get(screeningUrls.parameters, () => HttpResponse.json(someParameters())),
    );
    const user = await openPortfolio(aPortfolioPlanDto({ yearsWithoutHolidays: [2027, 2028] }));

    const warnings = await screen.findAllByText(/^Feriados de \d{4} não cadastrados/);
    expect(warnings.map((warning) => warning.textContent)).toEqual([
      'Feriados de 2027 não cadastrados: as datas pulam só fins de semana',
      'Feriados de 2028 não cadastrados: as datas pulam só fins de semana',
    ]);
    const links = screen.getAllByRole('link', { name: 'Cadastrar feriados' });
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/configuracoes',
      '/configuracoes',
    ]);

    const [, secondLink] = links;
    if (!secondLink) throw new Error('Falta o link do segundo ano.');
    await user.click(secondLink);

    expect(await screen.findByRole('heading', { level: 1, name: 'Configurações' })).toBeVisible();
  });

  it('HOL-07 shows no warning when every year of the tranches has holidays', async () => {
    await openPortfolio(aPortfolioPlanDto({ yearsWithoutHolidays: [] }));

    await screen.findByText('Desvios do plano: 0');
    expect(screen.queryByText(/não cadastrados/)).not.toBeInTheDocument();
  });

  it('PLN-10 shows the day the term was accepted', async () => {
    await openPortfolio(aPortfolioPlanDto({ acknowledgedAt: '2027-01-04T12:00:00.000Z' }));

    expect(await screen.findByText('Termo de ciência aceito em 04/01/2027')).toBeVisible();
  });

  it('SCH-10 and BUY-09 show the schedule and the active positions of the plan', async () => {
    await openPortfolio(
      aPortfolioPlanDto({ positions: [aPosition({ ticker: 'WEGE3' })], canBeDeleted: false }),
    );

    const schedule = await screen.findByRole('table', { name: 'Cronograma de lotes' });
    expect(
      within(schedule)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Lote 1', 'Lote 2', 'Lote 3', 'Lote 4', 'Lote 5']);
    const positions = screen.getByRole('table', { name: 'Posições ativas' });
    expect(within(positions).getByText('WEGE3')).toBeVisible();
  });

  it('PLN-12 deletes the plan after the confirmation and shows the empty state', async () => {
    let deletions = 0;
    server.use(
      http.delete(portfolioUrls.plan, () => {
        deletions += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = await openPortfolio(aPortfolioPlanDto({ canBeDeleted: true }));

    await user.click(await screen.findByRole('button', { name: 'Excluir plano' }));
    const dialog = await screen.findByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'Excluir plano' }));

    expect(await screen.findByText('Nenhum plano criado')).toBeVisible();
    expect(deletions).toBe(1);
    expect(screen.queryByRole('button', { name: 'Excluir plano' })).not.toBeInTheDocument();
  });

  it('PLN-12 keeps the plan when the user cancels the confirmation', async () => {
    const user = await openPortfolio(aPortfolioPlanDto({ canBeDeleted: true }));

    await user.click(await screen.findByRole('button', { name: 'Excluir plano' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Cancelar',
      }),
    );

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.getByText('Desvios do plano: 0')).toBeVisible();
  });

  it('PLN-13 hides "Excluir plano" once a purchase was confirmed', async () => {
    await openPortfolio(aPortfolioPlanDto({ canBeDeleted: false, positions: [aPosition()] }));

    await screen.findByText('Desvios do plano: 0');
    expect(screen.queryByRole('button', { name: 'Excluir plano' })).not.toBeInTheDocument();
  });

  it('PLN-13 shows the 409 detail of a refused deletion in a toast', async () => {
    const detail = 'O plano já tem compras confirmadas e não pode ser excluído';
    server.use(
      http.delete(portfolioUrls.plan, () =>
        HttpResponse.json(aProblem(409, 'PORTFOLIO_PLAN_HAS_PURCHASES_CONFLICT', detail), {
          status: 409,
        }),
      ),
    );
    const user = await openPortfolio(aPortfolioPlanDto({ canBeDeleted: true }));

    await user.click(await screen.findByRole('button', { name: 'Excluir plano' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Excluir plano' }),
    );

    expect(await screen.findByText(detail)).toBeVisible();
    expect(screen.getByText('Desvios do plano: 0')).toBeVisible();
  });

  it('WEB-05 shows a Skeleton while the plan loads', async () => {
    server.use(
      http.get(portfolioUrls.plan, async () => {
        await delay(100);
        return HttpResponse.json(aPortfolioPlanDto());
      }),
    );
    renderRoute('/carteira');

    expect(await screen.findByRole('status', { name: 'Carregando a carteira' })).toBeVisible();
    expect(await screen.findByText('Desvios do plano: 0')).toBeVisible();
  });

  it('WEB-05 shows the detail of a failed load in a toast', async () => {
    server.use(
      http.get(portfolioUrls.plan, () =>
        HttpResponse.json(aProblem(500, 'INTERNAL', 'A API falhou ao ler o plano.'), {
          status: 500,
        }),
      ),
    );
    renderRoute('/carteira');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('A API falhou ao ler o plano.');
    await waitFor(() => {
      expect(document.querySelector('[data-sonner-toast]')).toHaveTextContent(
        'A API falhou ao ler o plano.',
      );
    });
  });
});
