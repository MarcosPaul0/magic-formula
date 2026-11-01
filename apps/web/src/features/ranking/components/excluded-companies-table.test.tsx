import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ExcludedCompaniesTable } from './excluded-companies-table';

import { anExcludedCompany, aReasonCatalog } from '@/test/screening-api';

const ILLIQUID = anExcludedCompany({
  cnpj: '1',
  name: 'Ilíquida SA',
  ticker: 'ILIQ3',
  reasonCode: 'baixa_liquidez',
  reasonText: 'Liquidez abaixo do mínimo',
  evidence: [
    { label: 'Volume médio diário', value: '10' },
    { label: 'Liquidez mínima', value: '1000000' },
  ],
});
const BANK = anExcludedCompany({
  cnpj: '2',
  name: 'Banco SA',
  ticker: null,
  reasonCode: 'setor_financeiro',
  reasonText: 'Setor financeiro, excluído pelo livro (p. 105)',
  evidence: [{ label: 'Setor', value: 'Financeiro' }],
});

async function chooseReason(user: ReturnType<typeof userEvent.setup>, option: RegExp) {
  await user.click(screen.getByRole('combobox', { name: 'Filtrar por motivo' }));
  await user.click(await screen.findByRole('option', { name: option }));
}

function manyCompanies(total: number) {
  return Array.from({ length: total }, (_, index) =>
    anExcludedCompany({ cnpj: String(index), name: `Empresa ${String(index + 1)}` }),
  );
}

describe('RF-UNI-04 ExcludedCompaniesTable', () => {
  it('WEB-04 shows only the companies of the chosen reason and the values that caused it', async () => {
    const user = userEvent.setup();
    render(<ExcludedCompaniesTable companies={[ILLIQUID, BANK]} reasons={aReasonCatalog()} />);
    expect(screen.getByRole('row', { name: /Banco SA/ })).toBeVisible();

    await chooseReason(user, /^Liquidez abaixo do mínimo/);

    expect(screen.queryByRole('row', { name: /Banco SA/ })).not.toBeInTheDocument();
    const row = screen.getByRole('row', { name: /Ilíquida SA/ });
    expect(within(row).getByText('ILIQ3')).toBeVisible();
    expect(within(row).getByText('Liquidez abaixo do mínimo')).toBeVisible();
    expect(row).toHaveTextContent('Volume médio diário: 10');
    expect(row).toHaveTextContent('Liquidez mínima: 1000000');
  });

  it('WEB-04 offers "Todos os motivos" and the 12 reasons, with counts from the data and the text of the catalog', async () => {
    const user = userEvent.setup();
    render(
      <ExcludedCompaniesTable
        reasons={aReasonCatalog()}
        companies={[ILLIQUID, ILLIQUID, BANK].map((company, index) => ({
          ...company,
          cnpj: String(index),
        }))}
      />,
    );

    await user.click(screen.getByRole('combobox', { name: 'Filtrar por motivo' }));

    const options = await screen.findAllByRole('option');
    expect(options).toHaveLength(13);
    expect(options[0]).toHaveTextContent('Todos os motivos (3)');
    expect(
      screen.getByRole('option', { name: 'Liquidez abaixo do mínimo (2)' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: 'Setor financeiro, excluído pelo livro (p. 105) (1)' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: 'Valor da empresa zero ou negativo (0)' }),
    ).toBeInTheDocument();
  });

  it('WEB-04 goes back to every company when "Todos os motivos" is chosen', async () => {
    const user = userEvent.setup();
    render(<ExcludedCompaniesTable companies={[ILLIQUID, BANK]} reasons={aReasonCatalog()} />);
    await chooseReason(user, /^Liquidez abaixo do mínimo/);

    await chooseReason(user, /^Todos os motivos/);

    expect(screen.getByRole('row', { name: /Banco SA/ })).toBeVisible();
    expect(screen.getByRole('row', { name: /Ilíquida SA/ })).toBeVisible();
  });

  it('WEB-04 shows 50 companies per page, and "Próxima" shows the rest', async () => {
    const user = userEvent.setup();
    render(<ExcludedCompaniesTable companies={manyCompanies(51)} reasons={aReasonCatalog()} />);
    expect(screen.getAllByRole('row')).toHaveLength(51);
    expect(screen.getByText('Página 1 de 2')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Próxima' }));

    expect(screen.getByText('Página 2 de 2')).toBeVisible();
    expect(screen.getByRole('row', { name: /Empresa 51/ })).toBeVisible();
    expect(screen.queryByRole('row', { name: /Empresa 50\b/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled();
  });

  it('WEB-04 goes back to the first page when the filter changes', async () => {
    const user = userEvent.setup();
    render(<ExcludedCompaniesTable companies={manyCompanies(51)} reasons={aReasonCatalog()} />);
    await user.click(screen.getByRole('button', { name: 'Próxima' }));

    await chooseReason(user, /^Liquidez abaixo do mínimo/);

    expect(screen.getByText('Página 1 de 2')).toBeVisible();
    expect(screen.getByRole('row', { name: /Empresa 1\b/ })).toBeVisible();
  });

  it('WEB-04 goes back to the first page when the list shrinks without unmounting', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ExcludedCompaniesTable companies={manyCompanies(120)} reasons={aReasonCatalog()} />,
    );
    await user.click(screen.getByRole('button', { name: 'Próxima' }));
    await user.click(screen.getByRole('button', { name: 'Próxima' }));
    expect(screen.getByText('Página 3 de 3')).toBeVisible();

    rerender(<ExcludedCompaniesTable companies={manyCompanies(10)} reasons={aReasonCatalog()} />);

    expect(screen.getByText('Página 1 de 1')).toBeVisible();
    expect(screen.getAllByRole('row')).toHaveLength(11);
  });

  it('WEB-04 goes back to the first page when the list changes and still has that page', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ExcludedCompaniesTable companies={manyCompanies(120)} reasons={aReasonCatalog()} />,
    );
    await user.click(screen.getByRole('button', { name: 'Próxima' }));

    rerender(<ExcludedCompaniesTable companies={manyCompanies(110)} reasons={aReasonCatalog()} />);

    expect(screen.getByText('Página 1 de 3')).toBeVisible();
  });

  it('WEB-09 shows the message when no company has the chosen reason', async () => {
    const user = userEvent.setup();
    render(<ExcludedCompaniesTable companies={[ILLIQUID]} reasons={aReasonCatalog()} />);
    expect(screen.queryByText('Nenhuma empresa excluída por este motivo')).not.toBeInTheDocument();

    await chooseReason(user, /^Valor da empresa zero ou negativo/);

    expect(screen.getByText('Nenhuma empresa excluída por este motivo')).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
