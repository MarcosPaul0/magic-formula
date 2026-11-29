import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { RankingMarkerDto } from '@mf/contracts';

import { CompanyMarkers } from './company-markers';

import { TooltipProvider } from '@/components/ui/tooltip';

function renderMarkers(markers: readonly RankingMarkerDto[], daysSinceResults?: number) {
  render(
    <TooltipProvider>
      <CompanyMarkers markers={markers} daysSinceResults={daysSinceResults} />
    </TooltipProvider>,
  );
}

describe('RF-RNK-02 CompanyMarkers', () => {
  it('WEB-04 shows the negative EBIT marker as "Não elegível para compra", with no red', () => {
    renderMarkers(['ebit_negativo']);

    const badge = screen.getByText('Não elegível para compra');

    expect(badge).toBeVisible();
    expect(badge.className).not.toMatch(/(bg|text)-(destructive|success)/);
  });

  it('WEB-04 offers "Por quê?" next to "Não elegível para compra"', async () => {
    const user = userEvent.setup();
    renderMarkers(['ebit_negativo']);

    await user.click(screen.getByRole('button', { name: 'Por quê? Não elegível para compra' }));

    expect(await screen.findByRole('dialog')).toHaveTextContent('Livro, p. 51');
  });

  it('WEB-05 shows the E2 alert icon for a recent result, with the tooltip on hover', async () => {
    const user = userEvent.setup();
    renderMarkers(['resultado_recente']);
    const message = 'Resultado divulgado há poucos dias. O livro recomenda aguardar (p. 105)';
    const icon = screen.getByRole('button', { name: message });

    await user.hover(icon);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(message);
  });

  it('WEB-05 keeps the days in the alert when the universe knows them', () => {
    renderMarkers(['resultado_recente'], 3);

    expect(
      screen.getByRole('button', {
        name: 'Resultado divulgado há 3 dias. O livro recomenda aguardar (p. 105)',
      }),
    ).toBeVisible();
  });

  it('WEB-05 shows the other E2 markers with the same badges', () => {
    renderMarkers([
      'preco_estimado',
      'quantidade_acoes_inferida',
      'quantidade_acoes_suspeita',
      'versao_vigente_sem_linhas',
      'setor_indefinido',
    ]);

    expect(screen.getByText('Preço estimado')).toBeVisible();
    expect(screen.getByText('Quantidade de ações inferida')).toBeVisible();
    expect(screen.getByText('Quantidade de ações suspeita')).toBeVisible();
    expect(screen.getByText('Balanço anterior usado')).toBeVisible();
    expect(screen.getByText('Setor indefinido')).toBeVisible();
  });
});
