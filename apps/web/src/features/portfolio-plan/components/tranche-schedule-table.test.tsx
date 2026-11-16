import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { TrancheScheduleTable } from './tranche-schedule-table';

import { aTrancheSummary } from '@/test/portfolio-api';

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

describe('RF-CAR-02 TrancheScheduleTable', () => {
  it('SCH-10 shows number, date, shares, capital and status of each tranche, linking to it', () => {
    render(
      <MemoryRouter>
        <TrancheScheduleTable
          tranches={[
            aTrancheSummary({
              number: 1,
              scheduledDate: '2027-01-04',
              size: 7,
              capital: '25000.5',
              status: 'PURCHASED',
            }),
            aTrancheSummary({
              number: 2,
              scheduledDate: '2027-04-05',
              size: 7,
              capital: '25000.5',
              status: 'RECOMMENDED',
            }),
            aTrancheSummary({
              number: 3,
              scheduledDate: '2027-07-05',
              size: 6,
              capital: '1234567.891',
              status: 'PENDING',
            }),
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Lote',
      'Data prevista',
      'Ações',
      'Capital',
      'Situação',
    ]);
    expect(bodyRows()).toEqual([
      ['Lote 1', '04/01/2027', '7', 'R$ 25.000,50', 'Comprado'],
      ['Lote 2', '05/04/2027', '7', 'R$ 25.000,50', 'Recomendado'],
      ['Lote 3', '05/07/2027', '6', 'R$ 1.234.567,89', 'Pendente'],
    ]);
    expect(screen.getByRole('link', { name: 'Lote 3' })).toHaveAttribute(
      'href',
      '/carteira/lotes/3',
    );
  });
});
