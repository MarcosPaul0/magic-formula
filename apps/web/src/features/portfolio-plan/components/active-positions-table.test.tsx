import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ActivePositionsTable } from './active-positions-table';

import { aPosition } from '@/test/portfolio-api';

function bodyRows(): string[][] {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      Array.from(row.querySelectorAll('td, th')).map((cell) =>
        cell.textContent.replace(/\s/g, ' ').trim(),
      ),
    );
}

describe('RF-CAR-04 ActivePositionsTable', () => {
  it('BUY-09 lists ticker, tranche, purchase date, quantity, average price, costs and planned sale date', () => {
    render(
      <ActivePositionsTable
        positions={[
          aPosition({
            id: 'p1',
            ticker: 'WEGE3',
            trancheNumber: 1,
            purchaseDate: '2027-01-04',
            quantity: 1200,
            averagePrice: '46.16',
            costs: '4.9',
            plannedSaleDate: '2028-01-04',
          }),
          aPosition({
            id: 'p2',
            ticker: 'VALE3',
            trancheNumber: 2,
            purchaseDate: '2027-03-04',
            quantity: 55,
            averagePrice: '61.5',
            costs: '0',
            plannedSaleDate: '2028-03-06',
          }),
        ]}
      />,
    );

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Ticker',
      'Lote',
      'Data da compra',
      'Quantidade',
      'Preço médio',
      'Custos',
      'Venda prevista',
    ]);
    expect(bodyRows()).toEqual([
      ['WEGE3', '1', '04/01/2027', '1.200', 'R$ 46,16', 'R$ 4,90', '04/01/2028'],
      ['VALE3', '2', '04/03/2027', '55', 'R$ 61,50', 'R$ 0,00', '06/03/2028'],
    ]);
  });

  it('BUY-09 tells when there is no active position yet', () => {
    render(<ActivePositionsTable positions={[]} />);

    expect(
      screen.getByText('Nenhuma posição ativa. Confirme as compras de um lote.'),
    ).toBeVisible();
  });
});
