import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';

import { AppProviders } from '../providers';
import { appRoutes } from '../router';

import { server } from '@/test/msw-server';
import { aUniverse, screeningUrls, someParameters } from '@/test/screening-api';

function renderAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

describe('WEB-02 AppShell', () => {
  it('shows the header with the app name and the menu trigger', async () => {
    renderAt('/');

    await screen.findByRole('heading', { name: 'Início' });
    expect(screen.getByText('Fórmula Mágica B3')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toBeVisible();
  });

  it('marks the "Início" sidebar item as the current page on /', async () => {
    renderAt('/');

    const homeLink = await screen.findByRole('link', { name: 'Início' });

    expect(homeLink).toHaveAttribute('aria-current', 'page');
    expect(homeLink).toHaveAttribute('href', '/');
  });

  it('shows the home heading and the import hint', async () => {
    renderAt('/');

    expect(await screen.findByRole('heading', { level: 1, name: 'Início' })).toBeVisible();
    expect(screen.getByText('Importe os dados da CVM e da B3 para começar.')).toBeVisible();
  });

  it('shows the legal disclaimer banner', async () => {
    renderAt('/');

    await screen.findByRole('heading', { name: 'Início' });
    expect(screen.getByRole('note')).toHaveTextContent(/^Ferramenta educacional/);
  });
});

const screeningHandlers = () => [
  http.get(screeningUrls.universe, () => HttpResponse.json(aUniverse())),
  http.get(screeningUrls.parameters, () => HttpResponse.json(someParameters())),
];

describe('E2 AppShell routes', () => {
  it.each([
    ['/universo', 'Universo'],
    ['/configuracoes', 'Configurações'],
  ])('WEB-10 shows the legal disclaimer on %s', async (path, heading) => {
    server.use(...screeningHandlers());

    renderAt(path);

    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeVisible();
    expect(screen.getByRole('note')).toHaveTextContent(
      /^Ferramenta educacional.*Não constitui recomendação de investimento/,
    );
  });

  it.each([
    ['Universo', 'Universo', '/universo'],
    ['Configurações', 'Configurações', '/configuracoes'],
  ])(
    'WEB-13 opens the screen when the user clicks "%s" in the menu',
    async (item, heading, href) => {
      server.use(...screeningHandlers());
      const user = userEvent.setup();
      renderAt('/');
      const link = await screen.findByRole('link', { name: item });
      expect(link).toHaveAttribute('href', href);
      expect(link).not.toHaveAttribute('aria-current');

      await user.click(link);

      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeVisible();
      expect(link).toHaveAttribute('aria-current', 'page');
    },
  );
});
