import type { PurchaseFormValues } from '../lib/purchase-form';
import { PurchaseDialog } from './purchase-dialog';
import { TickerField } from './purchase-fields';

import { Button } from '@/components/ui/button';
import { formatIsoDate } from '@/lib/format';

type Props = { readonly onSubmit: (values: PurchaseFormValues) => Promise<unknown> };

/** DEV-04: compra de um ticker do ranking do lote que não está na recomendação. */
export function OffListPurchaseDialog({ onSubmit }: Props) {
  return (
    <PurchaseDialog
      title="Compra fora da recomendação"
      description="O ticker precisa estar no ranking usado por este lote. A compra fica registrada como desvio do plano."
      submitLabel="Adicionar compra"
      defaultValues={{
        ticker: '',
        purchaseDate: formatIsoDate(new Date()),
        quantity: Number.NaN,
        averagePrice: '',
        costs: '0',
      }}
      trigger={<Button variant="secondary">Adicionar compra fora da recomendação</Button>}
      onSubmit={onSubmit}
    >
      <TickerField />
    </PurchaseDialog>
  );
}
