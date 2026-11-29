import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { WhyButton, type WhyTopic } from './why-button';

import { TooltipProvider } from '@/components/ui/tooltip';

function renderWhy(topic: WhyTopic) {
  render(
    <TooltipProvider>
      <WhyButton topic={topic} />
    </TooltipProvider>,
  );
}

describe('RF-EDU-01 WhyButton', () => {
  it.each<[WhyTopic, string, string]>([
    ['returnOnCapital', 'ROC', 'Livro, p. 45–46 e p. 123'],
    ['earningsYield', 'EY', 'Livro, p. 124'],
    ['combinedRank', 'Pontuação', 'Livro, p. 51–52'],
    ['finalPosition', 'Posição', 'Livro, p. 51–52'],
    ['topRanked', 'Top 30', 'Livro, p. 102'],
    ['negativeEbit', 'Não elegível para compra', 'Livro, p. 51'],
  ])('EDU-01 opens the short explanation of %s with the book page', async (topic, label, page) => {
    const user = userEvent.setup();
    renderWhy(topic);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: `Por quê? ${label}` }));

    const explanation = await screen.findByRole('dialog', { name: label });
    expect(explanation).toHaveTextContent(page);
    expect(explanation.textContent.length).toBeGreaterThan(label.length + page.length + 40);
  });

  it('EDU-01 explains ROC as EBIT over tangible capital', async () => {
    const user = userEvent.setup();
    renderWhy('returnOnCapital');

    await user.click(screen.getByRole('button', { name: 'Por quê? ROC' }));

    expect(await screen.findByRole('dialog')).toHaveTextContent(/EBIT.*capital tangível/);
  });

  it('EDU-03 opens with Enter and closes with Escape, returning focus to the button', async () => {
    const user = userEvent.setup();
    renderWhy('earningsYield');
    const button = screen.getByRole('button', { name: 'Por quê? EY' });
    expect(button).toHaveAttribute('aria-label', 'Por quê? EY');
    expect(button).toHaveTextContent('Por quê?');

    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('dialog', { name: 'EY' })).toBeVisible();
    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(button).toHaveFocus();
  });
});
