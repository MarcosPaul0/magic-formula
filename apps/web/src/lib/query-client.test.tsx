import { QueryClientProvider, useMutation } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toaster } from 'sonner';
import { describe, expect, it } from 'vitest';

import { createQueryClient } from './query-client';

function FailingAction({ isErrorShownOnScreen }: { readonly isErrorShownOnScreen: boolean }) {
  const action = useMutation({
    mutationFn: () => Promise.reject(new Error('Aguarde o fim da atualização.')),
    meta: { isErrorShownOnScreen },
  });
  return (
    <button
      type="button"
      onClick={() => {
        action.mutate();
      }}
    >
      Agir
    </button>
  );
}

function renderAction(isErrorShownOnScreen: boolean) {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <Toaster />
      <FailingAction isErrorShownOnScreen={isErrorShownOnScreen} />
    </QueryClientProvider>,
  );
}

describe('createQueryClient', () => {
  it('shows the detail of a failed mutation in a toast', async () => {
    renderAction(false);

    await userEvent.click(screen.getByRole('button', { name: 'Agir' }));

    expect(await screen.findByText('Aguarde o fim da atualização.')).toBeVisible();
  });
});
