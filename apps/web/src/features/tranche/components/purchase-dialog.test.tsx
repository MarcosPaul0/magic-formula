import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { PurchaseFormValues } from '../lib/purchase-form';
import { PurchaseDialog } from './purchase-dialog';

import { Button } from '@/components/ui/button';

const suggested: PurchaseFormValues = {
  ticker: 'WEGE3',
  purchaseDate: '2026-11-16',
  quantity: 72,
  averagePrice: '46.16',
  costs: '0',
};

function renderDialog(onSubmit: (values: PurchaseFormValues) => Promise<unknown>) {
  render(
    <PurchaseDialog
      title="Confirmar compra de WEGE3"
      description="Informe o que você comprou de fato na corretora."
      submitLabel="Confirmar compra"
      defaultValues={suggested}
      trigger={<Button>Confirmar</Button>}
      onSubmit={onSubmit}
    />,
  );
  return userEvent.setup();
}

describe('RF-CAR-04 PurchaseDialog', () => {
  it('BUY-01 opens with the suggested date, quantity, average price and costs', async () => {
    const user = renderDialog(() => Promise.resolve());

    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    const dialog = await screen.findByRole('dialog', { name: 'Confirmar compra de WEGE3' });
    expect(within(dialog).getByLabelText('Data da compra')).toHaveValue('2026-11-16');
    expect(within(dialog).getByLabelText('Quantidade')).toHaveValue(72);
    expect(within(dialog).getByLabelText('Preço médio (R$)')).toHaveValue('46.16');
    expect(within(dialog).getByLabelText('Custos (R$)')).toHaveValue('0');
  });

  it('BUY-01 submits the values the user typed and closes', async () => {
    const submitted: PurchaseFormValues[] = [];
    const user = renderDialog((values) => {
      submitted.push(values);
      return Promise.resolve();
    });
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));
    const dialog = await screen.findByRole('dialog');

    await user.clear(within(dialog).getByLabelText('Quantidade'));
    await user.type(within(dialog).getByLabelText('Quantidade'), '70');
    await user.clear(within(dialog).getByLabelText('Custos (R$)'));
    await user.type(within(dialog).getByLabelText('Custos (R$)'), '4.90');
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar compra' }));

    expect(submitted).toEqual([{ ...suggested, quantity: 70, costs: '4.90' }]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('BUY-05 keeps the dialog open with the 422 detail of a refused purchase', async () => {
    const detail = 'A data da compra deve estar entre 16/11/2026 e hoje';
    const user = renderDialog(() => Promise.reject(new Error(detail)));
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar compra' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(detail);
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('BUY-05 asks for the quantity on the field when it is empty, without calling the API', async () => {
    let calls = 0;
    const user = renderDialog(() => {
      calls += 1;
      return Promise.resolve();
    });
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));
    const dialog = await screen.findByRole('dialog');

    await user.clear(within(dialog).getByLabelText('Quantidade'));
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar compra' }));

    expect(await within(dialog).findByText('Informe a quantidade de ações.')).toBeVisible();
    expect(calls).toBe(0);
  });
});
