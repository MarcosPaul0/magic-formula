import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { RankedCompanyDto } from '@mf/contracts';

import { CalculationMemory } from './calculation-memory';

import { TooltipProvider } from '@/components/ui/tooltip';
import {
  aCalculationMemory,
  aMarketCapPrice,
  aMemoryAccount,
  aRankedCompany,
  someCalculationSteps,
} from '@/test/screening-api';

function renderMemory(company: RankedCompanyDto) {
  render(
    <TooltipProvider>
      <CalculationMemory company={company} />
    </TooltipProvider>,
  );
}

function rowOf(tableName: string, text: string): HTMLElement {
  const table = screen.getByRole('table', { name: tableName });
  const row = within(table)
    .getAllByRole('row')
    .find((candidate) => candidate.textContent.includes(text));
  if (row === undefined) throw new Error(`Linha com "${text}" não encontrada em ${tableName}`);
  return row;
}

function stepValue(label: string): string {
  const term = screen.getByText(label, { selector: 'dt > span' });
  return (
    term.closest('dt')?.parentElement?.querySelector('dd')?.textContent.replace(/\s/g, ' ') ?? ''
  );
}

describe('RF-IND-05 CalculationMemory', () => {
  it('DET-07 shows each account with its value, source document and a "Ver na CVM" link in a new tab', () => {
    const account = aMemoryAccount();
    renderMemory(aRankedCompany({ memory: aCalculationMemory({ accounts: [account] }) }));

    const row = rowOf('Contas da CVM', '3.05');
    const link = within(row).getByRole('link', { name: 'Ver na CVM' });

    expect(row).toHaveTextContent('Resultado Antes do Resultado Financeiro e dos Tributos');
    expect(row).toHaveTextContent('EBIT acumulado no ano');
    expect(row).toHaveTextContent('R$ 3.805.395.000,00');
    expect(row).toHaveTextContent('ITR de 30/06/2026, versão 1');
    expect(row).toHaveTextContent('22/07/2026');
    expect(link).toHaveAttribute('href', account.document.link);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
  });

  it('DET-07 names an annual statement as DFP', () => {
    const annual = aMemoryAccount({
      usedFor: 'fixedAssets',
      accountCode: '1.02.03',
      description: 'Imobilizado',
      value: '9000000000',
      document: { ...aMemoryAccount().document, type: 'ANNUAL', referenceDate: '2025-12-31' },
    });
    renderMemory(aRankedCompany({ memory: aCalculationMemory({ accounts: [annual] }) }));

    expect(rowOf('Contas da CVM', '1.02.03')).toHaveTextContent('DFP de 31/12/2025, versão 1');
  });

  it('DET-07 shows the price, trade date and outstanding shares used in the market cap', () => {
    renderMemory(aRankedCompany({ memory: aCalculationMemory({ prices: [aMarketCapPrice()] }) }));

    const row = rowOf('Preços usados no valor de mercado', 'WEGE3');

    expect(row).toHaveTextContent('ON');
    expect(row).toHaveTextContent('R$ 46,16');
    expect(row).toHaveTextContent('27/10/2026');
    expect(row).toHaveTextContent('4.196.317.270');
  });

  it('DET-09 shows the markers at the top of the memory, with the same badges as the table', () => {
    renderMemory(aRankedCompany({ markers: ['preco_estimado', 'ebit_negativo'] }));

    const badge = screen.getByText('Preço estimado');
    const stepsHeading = screen.getByRole('heading', { name: 'Passos do cálculo' });

    expect(badge).toBeVisible();
    expect(screen.getByText('Não elegível para compra')).toBeVisible();
    expect(badge.compareDocumentPosition(stepsHeading)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('DET-10 shows money and percentages with two decimals', () => {
    const steps = someCalculationSteps({
      ebitTtm: '300000000.126',
      netWorkingCapital: '490000000',
      tangibleCapital: '1000000000.5',
      returnOnCapital: '0.300000000126',
      marketCap: '2040000000',
      netDebt: '-40000000',
      enterpriseValue: '2000000000',
      earningsYield: '0.16666',
    });
    renderMemory(aRankedCompany({ memory: aCalculationMemory({ steps }) }));

    expect(stepValue('EBIT LTM')).toBe('R$ 300.000.000,13');
    expect(stepValue('Capital tangível')).toBe('R$ 1.000.000.000,50');
    expect(stepValue('Dívida líquida')).toBe('-R$ 40.000.000,00');
    expect(stepValue('ROC')).toBe('30,00%');
    expect(stepValue('EY')).toBe('16,67%');
  });

  it('DET-10 shows each step with its formula', () => {
    renderMemory(aRankedCompany({ memory: aCalculationMemory() }));

    expect(screen.getByText('EY = EBIT LTM ÷ EV')).toBeVisible();
    expect(screen.getByText('ROC = EBIT LTM ÷ capital tangível')).toBeVisible();
  });

  it('DET-10 shows the positions, score, decile and Top 30 of the row', () => {
    const positions = {
      rocPosition: 3,
      eyPosition: 7,
      combinedRank: 10,
      finalPosition: 4,
      decile: 1,
    };
    renderMemory(
      aRankedCompany({
        ...positions,
        isTopRanked: true,
        memory: aCalculationMemory({ positions }),
      }),
    );

    expect(stepValue('Posição no ROC')).toBe('3');
    expect(stepValue('Posição no EY')).toBe('7');
    expect(stepValue('Pontuação')).toBe('10');
    expect(stepValue('Posição final')).toBe('4');
    expect(stepValue('Decil')).toBe('1');
    expect(stepValue('Top 30')).toBe('Sim');
  });

  it('EDU-01 explains ROC from the memory with the book page', async () => {
    const user = userEvent.setup();
    renderMemory(aRankedCompany({ memory: aCalculationMemory() }));

    await user.click(screen.getByRole('button', { name: 'Por quê? ROC' }));

    expect(await screen.findByRole('dialog')).toHaveTextContent('Livro, p. 45–46 e p. 123');
  });
});
