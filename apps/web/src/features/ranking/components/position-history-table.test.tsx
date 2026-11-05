import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PositionHistoryEntryDto } from '@mf/contracts';

import { PositionHistoryTable } from './position-history-table';

import { aPositionHistoryEntry } from '@/test/screening-api';

function renderHistory(entries: readonly PositionHistoryEntryDto[]) {
  render(<PositionHistoryTable entries={entries} />);
}

function bodyRows(): string[][] {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      Array.from(row.querySelectorAll('td, th')).map((cell) => cell.textContent.trim()),
    );
}

describe('RF-RNK-04 PositionHistoryTable', () => {
  it('HIS-01 shows as-of date, creation date, final position, decile and Top 30 for each snapshot', () => {
    renderHistory([
      aPositionHistoryEntry({
        snapshotId: 'snapshot-2',
        asOf: '2026-10-30',
        createdAt: '2026-10-31T13:00:00.000Z',
        finalPosition: 12,
        decile: 1,
        isTopRanked: true,
      }),
      aPositionHistoryEntry({
        snapshotId: 'snapshot-1',
        asOf: '2026-09-30',
        createdAt: '2026-10-01T13:00:00.000Z',
        finalPosition: 45,
        decile: 4,
        isTopRanked: false,
      }),
    ]);

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Data-base',
      'Calculado em',
      'Posição final',
      'Decil',
      'Top 30',
    ]);
    expect(bodyRows()).toEqual([
      ['30/10/2026', '31/10/2026, 10:00', '12', '1', 'Sim'],
      ['30/09/2026', '01/10/2026, 10:00', '45', '4', 'Não'],
    ]);
  });

  it('HIS-02 shows "Fora do ranking" on the row of a snapshot without the company', () => {
    renderHistory([
      aPositionHistoryEntry({
        asOf: '2026-08-31',
        createdAt: '2026-09-01T13:00:00.000Z',
        isRanked: false,
        finalPosition: null,
        decile: null,
        isTopRanked: false,
      }),
    ]);

    expect(bodyRows()).toEqual([['31/08/2026', '01/09/2026, 10:00', 'Fora do ranking']]);
  });

  it('HIS-01 tells when there is no history yet', () => {
    renderHistory([]);

    expect(screen.getByText('Nenhum ranking calculado ainda.')).toBeVisible();
  });
});
