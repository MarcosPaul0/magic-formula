import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';

import { AppProviders } from '@/app/providers';
import { appRoutes } from '@/app/router';

function renderAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

describe('WEB-03 NotFoundState', () => {
  it('shows "Página não encontrada" on an unknown path', async () => {
    renderAt('/rota-que-nao-existe');

    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
  });

  it('navigates to the home when "Voltar ao início" is clicked', async () => {
    const user = userEvent.setup();
    const router = renderAt('/rota-que-nao-existe');

    await user.click(await screen.findByRole('link', { name: 'Voltar ao início' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Início' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/');
    expect(screen.queryByText('Página não encontrada')).not.toBeInTheDocument();
  });
});
