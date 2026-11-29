import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AcknowledgementTerm } from './acknowledgement-term';

import { TooltipProvider } from '@/components/ui/tooltip';

describe('RF-EDU-02 AcknowledgementTerm', () => {
  it('PLN-07 shows the five points of RF-EDU-02, each with its page of the book', () => {
    render(
      <TooltipProvider>
        <AcknowledgementTerm />
      </TooltipProvider>,
    );

    const term = screen.getByRole('region', { name: 'Termo de ciência' });
    const points = within(term)
      .getAllByRole('listitem')
      .map((item) => item.textContent);
    expect(points).toEqual([
      'A estratégia pode ficar abaixo do mercado por anos. Livro, p. 68 e p. 78',
      'Só cerca de metade das ações escolhidas bate o mercado individualmente. Livro, p. 109',
      'Bater o mercado não é o mesmo que ganhar dinheiro. Livro, nota 24',
      'O compromisso mínimo é de 3 a 5 anos. Livro, p. 111',
      'Os resultados do livro são dos EUA (1988–2009) e não garantem resultados na B3.',
    ]);
  });
});
