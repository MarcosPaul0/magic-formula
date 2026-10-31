import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { EligibleCompanyDto } from '@mf/contracts';

import { EligibleCompaniesTable } from './eligible-companies-table';

import { TooltipProvider } from '@/components/ui/tooltip';
import { anEligibleCompany } from '@/test/screening-api';

function renderTable(companies: readonly EligibleCompanyDto[]) {
  render(
    <TooltipProvider>
      <EligibleCompaniesTable companies={companies} />
    </TooltipProvider>,
  );
}

function cellsOf(ticker: string): readonly (string | null)[] {
  const row = screen.getByRole('row', { name: new RegExp(ticker) });
  return within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent.replace(/\s/g, ' '));
}

describe('RF-UNI-04 EligibleCompaniesTable', () => {
  it('WEB-02 shows ticker, name, sector, market cap, liquidity, ROC, EY and markers', () => {
    renderTable([
      anEligibleCompany({
        ticker: 'WEGE3',
        name: 'WEG SA',
        sector: 'Bens Industriais',
        marketCap: '2040000000',
        liquidity: '2000000.5',
        returnOnCapital: '0.3',
        earningsYield: '0.16666',
        markers: ['preco_estimado'],
      }),
    ]);

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Ticker',
      'Nome',
      'Setor',
      'Valor de mercado',
      'Liquidez',
      'ROC',
      'EY',
      'Marcações',
    ]);
    expect(cellsOf('WEGE3')).toEqual([
      'WEGE3',
      'WEG SA',
      'Bens Industriais',
      'R$ 2.040.000.000,00',
      'R$ 2.000.000,50',
      '30,00%',
      '16,67%',
      'Preço estimado',
    ]);
  });

  it('WEB-02 keeps the order the API sent, without sorting again', () => {
    renderTable([
      anEligibleCompany({ cnpj: '1', ticker: 'ABEV3' }),
      anEligibleCompany({ cnpj: '2', ticker: 'WEGE3' }),
      anEligibleCompany({ cnpj: '3', ticker: 'KLBN11' }),
    ]);

    const [, ...rows] = screen.getAllByRole('row');
    const tickers = rows.map((row) => within(row).getAllByRole('cell')[0]?.textContent);

    expect(tickers).toEqual(['ABEV3', 'WEGE3', 'KLBN11']);
  });

  it('WEB-02 shows the pt-BR text of each marker', () => {
    renderTable([
      anEligibleCompany({
        markers: [
          'preco_estimado',
          'quantidade_acoes_inferida',
          'versao_vigente_sem_linhas',
          'setor_indefinido',
        ],
      }),
    ]);

    expect(screen.getByText('Preço estimado')).toBeVisible();
    expect(screen.getByText('Quantidade de ações inferida')).toBeVisible();
    expect(screen.getByText('Balanço anterior usado')).toBeVisible();
    expect(screen.getByText('Setor indefinido')).toBeVisible();
  });

  it('WEB-14 shows the pt-BR text of the suspect share count marker', () => {
    renderTable([anEligibleCompany({ markers: ['quantidade_acoes_suspeita'] })]);

    expect(screen.getByText('Quantidade de ações suspeita')).toBeVisible();
  });

  it('WEB-02 shows numbers right-aligned in tabular digits, and a negative ROC with no color', () => {
    renderTable([anEligibleCompany({ returnOnCapital: '-0.12' })]);

    const roc = screen.getByText('-12,00%');

    expect(roc).toHaveClass('text-right', 'tabular-nums');
    expect(roc.className).not.toMatch(/destructive|success/);
  });

  it('WEB-02 shows a dash when the company has no sector', () => {
    renderTable([anEligibleCompany({ sector: null })]);

    expect(cellsOf('WEGE3')[2]).toBe('—');
  });

  it('WEB-02 tells when no company is eligible', () => {
    renderTable([]);

    expect(screen.getByText('Nenhuma empresa elegível nesta data-base.')).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('WEB-05 shows the icon with the exact tooltip when hovered, for a recent result', async () => {
    const message = 'Resultado divulgado há 3 dias. O livro recomenda aguardar (p. 105)';
    const user = userEvent.setup();
    renderTable([anEligibleCompany({ markers: ['resultado_recente'], daysSinceResults: 3 })]);
    const icon = screen.getByRole('button', { name: message });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await user.hover(icon);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(message);
  });

  it('WEB-05 shows no icon when the company has no recent result', () => {
    renderTable([anEligibleCompany({ markers: [] })]);

    expect(screen.queryByRole('button', { name: /Resultado divulgado/ })).not.toBeInTheDocument();
  });
});
