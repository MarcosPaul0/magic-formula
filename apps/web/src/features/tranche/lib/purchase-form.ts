import {
  type OffListPurchaseRequest,
  OffListPurchaseRequestSchema,
  type RecommendationItemDto,
} from '@mf/contracts';

import { formatIsoDate } from '@/lib/format';

/**
 * Os campos de uma compra (BUY-01, BUY-04, DEV-04). O ticker vem da linha da recomendação ou,
 * fora da lista, do usuário.
 */
export const PurchaseFormSchema = OffListPurchaseRequestSchema.omit({ isOffList: true });

export type PurchaseFormValues = Omit<OffListPurchaseRequest, 'isOffList'>;

/** Só a forma é validada aqui; as faixas ficam no domínio, que responde 422 (BUY-05). */
export function purchaseShapeError(issue: {
  readonly path?: readonly PropertyKey[] | undefined;
}): string {
  const field = issue.path?.[0];
  if (field === 'ticker') return 'Informe o ticker.';
  if (field === 'purchaseDate') return 'Informe a data da compra.';
  if (field === 'quantity') return 'Informe a quantidade de ações.';
  return 'Informe um valor em reais, com ponto para separar os decimais.';
}

/** Os valores sugeridos de uma ação da recomendação, comprada hoje e sem custos. */
export function suggestedPurchase(item: RecommendationItemDto, today: Date): PurchaseFormValues {
  return {
    ticker: item.ticker,
    purchaseDate: formatIsoDate(today),
    quantity: item.suggestedQuantity,
    averagePrice: item.referencePrice,
    costs: '0',
  };
}
