import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';

import type { RankedCompanyDto } from '@mf/contracts';

import { RankingTable } from './ranking-table';

import { TooltipProvider } from '@/components/ui/tooltip';
import { aRankedCompany, rankedCompanies } from '@/test/screening-api';

const SNAPSHOT_ID = 'snapshot-1';

function DetailProbe() {
  const location = useLocation();
  return <p data-testid="detail">{`${location.pathname}${location.search}`}</p>;
}

function renderTable(companies: readonly RankedCompanyDto[]) {
  const router = createMemoryRouter(
    [
      {
        path: '/ranking',
        element: <RankingTable snapshotId={SNAPSHOT_ID} companies={companies} />,
      },
      { path: '/ranking/:ticker', element: <DetailProbe /> },
    ],
    { initialEntries: ['/ranking'] },
  );
  render(
    <TooltipProvider>
      <RouterProvider router={router} />
    </TooltipProvider>,
  );
}

function dataRows(): HTMLElement[] {
  const [, ...rows] = screen.getAllByRole('row');
  return rows;
}

function tickers(): (string | null)[] {
  return dataRows().map((row) => within(row).queryByRole('link')?.textContent ?? null);
}

function header(name: string): HTMLElement {
  const sortButton = screen.getByRole('button', { name: new RegExp(`^Ordenar por ${name}$`) });
  const cell = sortButton.closest('th');
  if (cell === null) throw new Error(`Cabeçalho ${name} fora de um <th>`);
  return cell;
}

const COLUMN_LABELS = [
  'Posição',
  'Ticker',
  'Nome',
  'Setor',
  'ROC',
  'EY',
  'Pos. ROC',
  'Pos. EY',
  'Pontuação',
  'Decil',
  'Valor de mercado',
  'Liquidez',
  'Marcações',
];

describe('RF-RNK-02 RankingTable', () => {
  it('WEB-02 shows the ranking columns in order', () => {
    renderTable([aRankedCompany()]);

    const headers = screen.getAllByRole('columnheader');

    expect(headers).toHaveLength(COLUMN_LABELS.length);
    COLUMN_LABELS.forEach((label, index) => {
      expect(headers[index]).toHaveTextContent(label);
    });
  });

  it('WEB-02 shows each value of a row in its column', () => {
    renderTable([
      aRankedCompany({
        finalPosition: 3,
        ticker: 'WEGE3',
        name: 'WEG SA',
        sector: 'Bens Industriais',
        returnOnCapital: '0.3',
        earningsYield: '0.16666',
        rocPosition: 2,
        eyPosition: 5,
        combinedRank: 7,
        decile: 1,
        marketCap: '2040000000',
        liquidity: '2000000.5',
        markers: ['preco_estimado'],
        isTopRanked: false,
      }),
    ]);

    const cells = within(dataRows()[0] ?? document.body).getAllByRole('cell');

    expect(cells.map((cell) => cell.textContent.replace(/\s/g, ' '))).toEqual([
      '3',
      'WEGE3',
      'WEG SA',
      'Bens Industriais',
      '30,00%',
      '16,67%',
      '2',
      '5',
      '7',
      '1',
      'R$ 2.040.000.000,00',
      'R$ 2.000.000,50',
      'Preço estimado',
    ]);
  });

  it('WEB-02 shows a dash when the company has no sector', () => {
    renderTable([aRankedCompany({ sector: null })]);

    expect(within(dataRows()[0] ?? document.body).getAllByRole('cell')[3]).toHaveTextContent('—');
  });

  it('WEB-03 marks only the Top 30 rows with the "Top 30" badge', () => {
    renderTable(rankedCompanies(40));

    const rows = dataRows();

    expect(
      within(screen.getByRole('table')).getAllByText('Top 30', { selector: '[data-slot="badge"]' }),
    ).toHaveLength(30);
    expect(within(rows[29] ?? document.body).getByText('Top 30')).toBeVisible();
    expect(within(rows[30] ?? document.body).queryByText('Top 30')).not.toBeInTheDocument();
  });

  it('WEB-03 explains the Top 30 with "Por quê?"', async () => {
    const user = userEvent.setup();
    renderTable(rankedCompanies(3));

    await user.click(screen.getByRole('button', { name: 'Por quê? Top 30' }));

    expect(await screen.findByRole('dialog', { name: 'Top 30' })).toHaveTextContent(
      'Livro, p. 102',
    );
  });

  it('WEB-03 offers "Por quê?" next to Posição, ROC, EY and Pontuação', () => {
    renderTable([aRankedCompany()]);

    expect(
      within(header('Posição')).getByRole('button', { name: 'Por quê? Posição' }),
    ).toBeVisible();
    expect(within(header('ROC')).getByRole('button', { name: 'Por quê? ROC' })).toBeVisible();
    expect(within(header('EY')).getByRole('button', { name: 'Por quê? EY' })).toBeVisible();
    expect(
      within(header('Pontuação')).getByRole('button', { name: 'Por quê? Pontuação' }),
    ).toBeVisible();
  });

  it('WEB-07 starts ordered by final position, marked ascending', () => {
    renderTable([
      aRankedCompany({ ticker: 'BBBB3', finalPosition: 2 }),
      aRankedCompany({ ticker: 'AAAA3', finalPosition: 1 }),
    ]);

    expect(tickers()).toEqual(['AAAA3', 'BBBB3']);
    expect(header('Posição')).toHaveAttribute('aria-sort', 'ascending');
    expect(header('EY')).toHaveAttribute('aria-sort', 'none');
  });

  it('WEB-07 sorts by EY when its header is clicked, alternating ascending and descending', async () => {
    const user = userEvent.setup();
    renderTable([
      aRankedCompany({ ticker: 'AAAA3', finalPosition: 1, earningsYield: '0.2' }),
      aRankedCompany({ ticker: 'BBBB3', finalPosition: 2, earningsYield: '0.15' }),
      aRankedCompany({ ticker: 'CCCC3', finalPosition: 3, earningsYield: '0.9' }),
    ]);

    await user.click(screen.getByRole('button', { name: 'Ordenar por EY' }));

    expect(tickers()).toEqual(['BBBB3', 'AAAA3', 'CCCC3']);
    expect(header('EY')).toHaveAttribute('aria-sort', 'ascending');
    expect(header('Posição')).toHaveAttribute('aria-sort', 'none');

    await user.click(screen.getByRole('button', { name: 'Ordenar por EY' }));

    expect(tickers()).toEqual(['CCCC3', 'AAAA3', 'BBBB3']);
    expect(header('EY')).toHaveAttribute('aria-sort', 'descending');
  });

  it('WEB-08 shows only the rows whose ticker or name contains the search', async () => {
    const user = userEvent.setup();
    renderTable([
      aRankedCompany({ ticker: 'WEGE3', name: 'WEG SA', finalPosition: 1 }),
      aRankedCompany({ ticker: 'SMTO3', name: 'São Martinho SA', finalPosition: 2 }),
      aRankedCompany({ ticker: 'VALE3', name: 'Vale SA', finalPosition: 3 }),
    ]);

    await user.type(screen.getByRole('searchbox', { name: 'Buscar empresa' }), 'sao');

    expect(tickers()).toEqual(['SMTO3']);
  });

  it('WEB-08 tells when the search finds nothing', async () => {
    const user = userEvent.setup();
    renderTable([aRankedCompany()]);

    await user.type(screen.getByRole('searchbox', { name: 'Buscar empresa' }), 'xyz');

    expect(screen.getByText('Nenhuma empresa encontrada para "xyz"')).toBeVisible();
  });

  it('WEB-09 shows 50 rows per page with "Página X de Y" and previous and next buttons', async () => {
    const user = userEvent.setup();
    renderTable(rankedCompanies(120));
    const previous = screen.getByRole('button', { name: 'Página anterior' });
    const next = screen.getByRole('button', { name: 'Próxima página' });

    expect(dataRows()).toHaveLength(50);
    expect(screen.getByText('Página 1 de 3')).toBeVisible();
    expect(previous).toBeDisabled();

    await user.click(next);

    expect(screen.getByText('Página 2 de 3')).toBeVisible();
    expect(tickers()[0]).toBe('EMP513');
    await user.click(next);
    expect(screen.getByText('Página 3 de 3')).toBeVisible();
    expect(dataRows()).toHaveLength(20);
    expect(next).toBeDisabled();

    await user.click(previous);

    expect(screen.getByText('Página 2 de 3')).toBeVisible();
  });

  it('WEB-10 goes back to page 1 when the search changes', async () => {
    const user = userEvent.setup();
    renderTable(rankedCompanies(120));
    await user.click(screen.getByRole('button', { name: 'Próxima página' }));
    expect(screen.getByText('Página 2 de 3')).toBeVisible();

    await user.type(screen.getByRole('searchbox', { name: 'Buscar empresa' }), 'Empresa');

    expect(screen.getByText('Página 1 de 3')).toBeVisible();
    expect(tickers()[0]).toBe('EMP013');
  });

  it('WEB-10 goes back to page 1 when the sorting changes', async () => {
    const user = userEvent.setup();
    renderTable(rankedCompanies(120));
    await user.click(screen.getByRole('button', { name: 'Próxima página' }));

    await user.click(screen.getByRole('button', { name: 'Ordenar por Ticker' }));

    expect(screen.getByText('Página 1 de 3')).toBeVisible();
    expect(tickers()[0]).toBe('EMP013');
  });

  it('WEB-18 opens the company detail in this snapshot when the ticker is clicked', async () => {
    const user = userEvent.setup();
    renderTable([aRankedCompany({ ticker: 'WEGE3' })]);

    await user.click(screen.getByRole('link', { name: 'WEGE3' }));

    expect(await screen.findByTestId('detail')).toHaveTextContent(
      '/ranking/WEGE3?snapshot=snapshot-1',
    );
  });

  it('WEB-19 formats percentages, money and integers in pt-BR, right-aligned in tabular digits', () => {
    renderTable([
      aRankedCompany({
        earningsYield: '0.16666',
        marketCap: '1234.5',
        combinedRank: 1234,
      }),
    ]);

    const percent = screen.getByText('16,67%');

    expect(percent).toHaveClass('text-right', 'tabular-nums');
    expect(screen.getByText('R$ 1.234,50')).toBeVisible();
    expect(screen.getByText('1.234')).toHaveClass('text-right', 'tabular-nums');
  });

  it('WEB-19 shows a negative ROC with no green or red', () => {
    renderTable([aRankedCompany({ returnOnCapital: '-0.12' })]);

    expect(screen.getByText('-12,00%').className).not.toMatch(/destructive|success/);
  });

  it('WEB-22 uses <th scope="col"> on every column header', () => {
    renderTable([aRankedCompany()]);

    screen.getAllByRole('columnheader').forEach((cell) => {
      expect(cell.tagName).toBe('TH');
      expect(cell).toHaveAttribute('scope', 'col');
    });
  });

  it('WEB-22 sorts, searches and pages with the keyboard only', async () => {
    const user = userEvent.setup();
    renderTable(rankedCompanies(120));
    const search = screen.getByRole('searchbox', { name: 'Buscar empresa' });
    const sortByTicker = screen.getByRole('button', { name: 'Ordenar por Ticker' });
    const next = screen.getByRole('button', { name: 'Próxima página' });

    search.focus();
    await user.keyboard('emp05');
    expect(tickers()).toEqual(['EMP053']);

    sortByTicker.focus();
    await user.keyboard('{Enter}');
    expect(header('Ticker')).toHaveAttribute('aria-sort', 'ascending');

    await user.clear(search);
    next.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByText('Página 2 de 3')).toBeVisible();
  });

  it('shows the empty table with "Nenhuma empresa elegível nesta data-base"', () => {
    renderTable([]);

    expect(screen.getAllByRole('columnheader')).toHaveLength(COLUMN_LABELS.length);
    expect(screen.getByText('Nenhuma empresa elegível nesta data-base')).toBeVisible();
  });
});
