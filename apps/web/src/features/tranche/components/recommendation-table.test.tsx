import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import type { TrancheRecommendationDto } from '@mf/contracts';

import { RecommendationTable } from './recommendation-table';

import { aRecommendationItem, aTrancheRecommendation } from '@/test/portfolio-api';

const ZERO_QUANTITY_WARNING = 'Capital por ação menor que o preço do lote padrão';

function renderTable(recommendation: TrancheRecommendationDto, capital = '20000') {
  render(
    <MemoryRouter>
      <RecommendationTable recommendation={recommendation} capital={capital} />
    </MemoryRouter>,
  );
}

function normalized(text: string | null): string {
  return (text ?? '').replace(/\s/g, ' ').trim();
}

function bodyRows(): string[][] {
  const table = screen.getByRole('table', { name: 'Recomendação do lote' });
  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      Array.from(row.querySelectorAll('td, th')).map((cell) => normalized(cell.textContent)),
    );
}

function summaryValue(label: string): string {
  const term = screen.getByText(label, { selector: 'dt' });
  return normalized(term.nextElementSibling?.textContent ?? null);
}

describe('RF-CAR-03 RecommendationTable', () => {
  it('REC-06 shows ticker, ranking position, reference price, session date, quantity, value and status per stock', () => {
    renderTable(
      aTrancheRecommendation({
        items: [
          aRecommendationItem(),
          aRecommendationItem({
            ticker: 'VALE3',
            finalPosition: 4,
            referencePrice: '61.5',
            priceDate: '2026-10-26',
            suggestedQuantity: 54,
            suggestedValue: '3321',
            status: 'CONFIRMED',
          }),
        ],
      }),
    );

    expect(bodyRows()).toEqual([
      ['WEGE3', '1', 'R$ 46,16', '27/10/2026', '72', 'R$ 3.323,52', 'Aberta'],
      ['VALE3', '4', 'R$ 61,50', '26/10/2026', '54', 'R$ 3.321,00', 'Comprada'],
    ]);
  });

  it('REC-06 shows the tranche capital, the total and the cash leftover', () => {
    renderTable(aTrancheRecommendation({ total: '19950.4', leftover: '49.6' }), '20000');

    expect(summaryValue('Capital do lote')).toBe('R$ 20.000,00');
    expect(summaryValue('Total')).toBe('R$ 19.950,40');
    expect(summaryValue('Sobra de caixa')).toBe('R$ 49,60');
  });

  it('REC-08 shows the as-of date of the snapshot with "Ver ranking" opening /ranking?snapshot=<id>', () => {
    renderTable(aTrancheRecommendation({ snapshotId: 'snap 7', rankingAsOf: '2026-10-27' }));

    expect(screen.getByText('Ranking de 27/10/2026')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Ver ranking' })).toHaveAttribute(
      'href',
      '/ranking?snapshot=snap%207',
    );
  });

  it('REC-14 shows the warning on the row whose suggested quantity is 0, and only there', () => {
    renderTable(
      aTrancheRecommendation({
        items: [
          aRecommendationItem({ ticker: 'WEGE3' }),
          aRecommendationItem({
            ticker: 'CARO3',
            referencePrice: '4000',
            suggestedQuantity: 0,
            suggestedValue: '0',
          }),
        ],
      }),
    );

    const [wegeRow, caroRow] = within(screen.getByRole('table', { name: 'Recomendação do lote' }))
      .getAllByRole('row')
      .slice(1);
    if (!wegeRow || !caroRow) throw new Error('Faltam linhas na tabela.');
    expect(within(caroRow).getByText(ZERO_QUANTITY_WARNING)).toBeVisible();
    expect(within(wegeRow).queryByText(ZERO_QUANTITY_WARNING)).not.toBeInTheDocument();
  });

  it('WEB-06 formats money as R$ 1.234,56, dates as DD/MM/AAAA and quantities with thousands separators', () => {
    renderTable(
      aTrancheRecommendation({
        items: [
          aRecommendationItem({
            referencePrice: '1234.56',
            priceDate: '2026-01-05',
            suggestedQuantity: 12345,
            suggestedValue: '15240143.2',
          }),
        ],
        total: '15240143.2',
        leftover: '1234.5',
      }),
      '15241377.7',
    );

    expect(bodyRows()[0]).toEqual([
      'WEGE3',
      '1',
      'R$ 1.234,56',
      '05/01/2026',
      '12.345',
      'R$ 15.240.143,20',
      'Aberta',
    ]);
    expect(summaryValue('Sobra de caixa')).toBe('R$ 1.234,50');
  });
});
