import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { BookReference } from './book-reference';

import { TooltipProvider } from '@/components/ui/tooltip';

function renderWithTooltip(ui: ReactNode) {
  render(<TooltipProvider>{ui}</TooltipProvider>);
}

describe('RF-EDU-01 BookReference', () => {
  it('EDU-02 shows "Livro, p. N" for a single page', () => {
    renderWithTooltip(<BookReference page={104} />);

    expect(screen.getByText('Livro, p. 104')).toBeVisible();
  });

  it('EDU-02 shows "Livro, p. N" for a range of pages', () => {
    renderWithTooltip(<BookReference pages="45–46 e p. 123" />);

    expect(screen.getByText('Livro, p. 45–46 e p. 123')).toBeVisible();
  });

  it('EDU-02 shows "Livro, nota N" for a note of the book', () => {
    renderWithTooltip(<BookReference note={24} />);

    expect(screen.getByText('Livro, nota 24')).toBeVisible();
  });

  it('EDU-02 names the book in a tooltip when the reference gets keyboard focus', async () => {
    const user = userEvent.setup();
    renderWithTooltip(<BookReference page={102} />);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await user.tab();

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'A Fórmula Mágica, de Joel Greenblatt, p. 102',
    );
  });
});
