import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';

import { UniversePage } from './universe-page';

import { AppProviders } from '@/app/providers';
import { aProblem } from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import {
  anEligibleCompany,
  anExcludedCompany,
  aUniverse,
  screeningUrls,
} from '@/test/screening-api';

function renderPage() {
  const router = createMemoryRouter(
    [
      { path: '/universo', element: <UniversePage /> },
      { path: '/dados', element: <h1>Tela de dados</h1> },
    ],
    { initialEntries: ['/universo'] },
  );
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

function summaryValue(label: string): HTMLElement | null {
  const value = screen.getByText(label, { selector: 'dt' }).nextElementSibling;
  return value instanceof HTMLElement ? value : null;
}

/** Responde pela data pedida, como a API; sem `asOf`, o último pregão. */
function universeByAsOf() {
  const asked: (string | null)[] = [];
  const handler = http.get(screeningUrls.universe, ({ request }) => {
    const asOf = new URL(request.url).searchParams.get('asOf');
    asked.push(asOf);
    return HttpResponse.json(
      asOf === '2026-06-30'
        ? aUniverse({
            asOf: '2026-06-30',
            eligible: [anEligibleCompany(), anEligibleCompany({ ticker: 'ABEV3' })],
            excluded: [
              anExcludedCompany(),
              anExcludedCompany({ cnpj: '1' }),
              anExcludedCompany({ cnpj: '2' }),
            ],
          })
        : aUniverse(),
    );
  });
  return { asked, handler };
}

describe('RF-UNI-04 UniversePage', () => {
  it('WEB-01 shows the as-of date and both totals', async () => {
    server.use(
      http.get(screeningUrls.universe, () =>
        HttpResponse.json(
          aUniverse({
            excluded: [anExcludedCompany(), anExcludedCompany({ cnpj: '1' })],
          }),
        ),
      ),
    );

    renderPage();

    await screen.findByText('Elegíveis');
    expect(summaryValue('Data-base')).toHaveTextContent('30/10/2026');
    expect(summaryValue('Elegíveis')).toHaveTextContent(/^1$/);
    expect(summaryValue('Excluídas')).toHaveTextContent(/^2$/);
    expect(screen.getByLabelText('Data-base')).toHaveValue('2026-10-30');
  });

  it('WEB-03 reloads both lists for the date the user picks', async () => {
    const { asked, handler } = universeByAsOf();
    server.use(handler);
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Elegíveis');
    expect(summaryValue('Elegíveis')).toHaveTextContent(/^1$/);

    await user.clear(screen.getByLabelText('Data-base'));
    await user.type(screen.getByLabelText('Data-base'), '2026-06-30');

    await screen.findByText('30/06/2026');
    expect(summaryValue('Elegíveis')).toHaveTextContent(/^2$/);
    expect(summaryValue('Excluídas')).toHaveTextContent(/^3$/);
    expect(asked.at(-1)).toBe('2026-06-30');
    expect(screen.getByLabelText('Data-base')).toHaveValue('2026-06-30');
  });

  it('WEB-03 shows the detail when the picked date is in the future, and keeps the field', async () => {
    const detail = 'A data-base não pode estar no futuro. Escolha uma data até hoje.';
    server.use(
      http.get(screeningUrls.universe, ({ request }) =>
        new URL(request.url).searchParams.get('asOf') === '2027-01-15'
          ? HttpResponse.json(aProblem(422, 'SCREENING_AS_OF_IN_FUTURE', detail), { status: 422 })
          : HttpResponse.json(aUniverse()),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Elegíveis');

    await user.clear(screen.getByLabelText('Data-base'));
    await user.type(screen.getByLabelText('Data-base'), '2027-01-15');

    expect(await screen.findByRole('alert')).toHaveTextContent(detail);
    expect(screen.getByLabelText('Data-base')).toHaveValue('2027-01-15');
  });

  it('WEB-06 shows the empty state with a link that opens /dados when there are no quotes', async () => {
    server.use(
      http.get(screeningUrls.universe, () =>
        HttpResponse.json(aProblem(422, 'SCREENING_NO_QUOTES', 'Não há cotações.'), {
          status: 422,
        }),
      ),
    );
    const user = userEvent.setup();
    renderPage();

    const link = await screen.findByRole('link', { name: 'Dados' });
    expect(screen.getByText('Não há cotações importadas até esta data')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Tentar novamente' })).not.toBeInTheDocument();
    await user.click(link);

    expect(await screen.findByRole('heading', { name: 'Tela de dados' })).toBeVisible();
  });

  it('WEB-07 shows a skeleton while the list loads', async () => {
    server.use(
      http.get(screeningUrls.universe, async () => {
        await delay(50);
        return HttpResponse.json(aUniverse());
      }),
    );

    renderPage();

    expect(
      await screen.findByRole('status', { name: 'Carregando o universo' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Elegíveis')).not.toBeInTheDocument();
    await screen.findByText('Elegíveis');
    expect(screen.queryByRole('status', { name: 'Carregando o universo' })).not.toBeInTheDocument();
  });

  it('WEB-08 shows the API detail, and "Tentar novamente" reads the list again', async () => {
    const detail = 'Falha ao ler a base. Tente de novo.';
    let isApiDown = true;
    server.use(
      http.get(screeningUrls.universe, () =>
        isApiDown
          ? HttpResponse.json(aProblem(500, 'INTERNAL', detail), { status: 500 })
          : HttpResponse.json(aUniverse()),
      ),
    );
    const user = userEvent.setup();
    renderPage();

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText(detail)).toBeVisible();
    isApiDown = false;
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await screen.findByText('Elegíveis');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(summaryValue('Data-base')).toHaveTextContent('30/10/2026');
  });
});
