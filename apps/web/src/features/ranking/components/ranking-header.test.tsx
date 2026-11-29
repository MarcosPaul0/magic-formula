import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { RankingSnapshotDto } from '@mf/contracts';

import { RankingHeader } from './ranking-header';

import { aRankingSnapshot, rankedCompanies, someParameters } from '@/test/screening-api';

function renderHeader(snapshot: RankingSnapshotDto) {
  render(<RankingHeader snapshot={snapshot} />);
}

function valueOf(term: string): string | null {
  const label = screen.getByText(term, { selector: 'dt' });
  return label.nextElementSibling?.textContent.replace(/\s/g, ' ') ?? null;
}

describe('RF-RNK-02 RankingHeader', () => {
  it('WEB-06 shows the as-of date, the algorithm version and the universe size', () => {
    renderHeader(
      aRankingSnapshot({
        asOf: '2026-10-30',
        algorithmVersion: '1.0.0',
        companies: rankedCompanies(112),
      }),
    );

    expect(valueOf('Data-base')).toBe('30/10/2026');
    expect(valueOf('Versão do algoritmo')).toBe('1.0.0');
    expect(valueOf('Tamanho do universo')).toBe('112');
  });

  it('WEB-19 formats the as-of date as DD/MM/AAAA and an amount with cents as 1.234,56', () => {
    renderHeader(
      aRankingSnapshot({
        asOf: '2026-03-05',
        parameters: someParameters({ minDailyLiquidity: '1234567.89' }),
      }),
    );

    expect(valueOf('Data-base')).toBe('05/03/2026');
    expect(valueOf('Liquidez mínima diária')).toBe('R$ 1.234.567,89/dia');
  });

  it('WEB-06 shows every parameter used in the snapshot, in pt-BR', () => {
    renderHeader(
      aRankingSnapshot({
        parameters: someParameters({
          minDailyLiquidity: '2500000',
          liquidityWindowSessions: 21,
          minMarketCap: '1000000000',
          maxStatementAgeDays: 200,
          recentResultsDays: 7,
          blockRecentResults: false,
          floorNegativeWorkingCapital: true,
          excludedSectors: ['FINANCIAL'],
        }),
      }),
    );
    const parameters = screen.getByRole('region', { name: 'Parâmetros usados' });

    expect(within(parameters).getAllByRole('term')).toHaveLength(12);
    expect(valueOf('Liquidez mínima diária')).toBe('R$ 2.500.000,00/dia');
    expect(valueOf('Janela de liquidez')).toBe('21 pregões');
    expect(valueOf('Valor de mercado mínimo')).toBe('R$ 1.000.000.000,00');
    expect(valueOf('Idade máxima do balanço')).toBe('200 dias');
    expect(valueOf('Dias de resultado recente')).toBe('7 dias');
    expect(valueOf('Bloquear compra com resultado recente')).toBe('Desligado');
    expect(valueOf('Zerar capital de giro negativo')).toBe('Ligado');
    expect(valueOf('Setores excluídos')).toBe('Financeiro');
  });

  it('WEB-06 says "Nenhum" when no sector is excluded', () => {
    renderHeader(aRankingSnapshot({ parameters: someParameters({ excludedSectors: [] }) }));

    expect(valueOf('Setores excluídos')).toBe('Nenhum');
  });

  it('EXP-01 offers "Exportar CSV" as a download of the snapshot on screen', () => {
    renderHeader(aRankingSnapshot({ id: 'snapshot-9' }));

    const link = screen.getByRole('link', { name: 'Exportar CSV' });

    expect(link).toHaveAttribute('href', '/api/v1/ranking-snapshots/snapshot-9/export?format=csv');
    expect(link).toHaveAttribute('download');
  });

  it('EXP-02 offers "Exportar XLSX" as a download of the snapshot on screen', () => {
    renderHeader(aRankingSnapshot({ id: 'snapshot-9' }));

    const link = screen.getByRole('link', { name: 'Exportar XLSX' });

    expect(link).toHaveAttribute('href', '/api/v1/ranking-snapshots/snapshot-9/export?format=xlsx');
    expect(link).toHaveAttribute('download');
  });
});
