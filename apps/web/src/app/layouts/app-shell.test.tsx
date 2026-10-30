import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';

import { AppProviders } from '../providers';
import { appRoutes } from '../router';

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
