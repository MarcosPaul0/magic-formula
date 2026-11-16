import { useFormContext } from 'react-hook-form';

import type { PurchaseFormValues as PurchaseValues } from '../lib/purchase-form';

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { formatMoney } from '@/lib/format';
type MoneyName = 'averagePrice' | 'costs';

/** O valor digitado aparece em R$, para quem digitar "46,16" ver o que a API vai ler. */
function MoneyPreview({ value }: { readonly value: string }) {
  const preview = formatMoney(value);
  if (preview === value) return null;
  return <FormDescription className="text-caption tabular-nums">{preview}</FormDescription>;
}

function MoneyField({ name, label }: { readonly name: MoneyName; readonly label: string }) {
  const { control } = useFormContext<PurchaseValues>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input inputMode="decimal" className="tabular-nums" {...field} />
          </FormControl>
          <MoneyPreview value={field.value} />
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** BUY-01: data, quantidade, preço médio e custos de uma compra. */
export function PurchaseFields() {
  const { control } = useFormContext<PurchaseValues>();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField
        control={control}
        name="purchaseDate"
        render={({ field }) => (
          <FormItem className="content-start">
            <FormLabel>Data da compra</FormLabel>
            <FormControl>
              <Input type="date" className="tabular-nums" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="quantity"
        render={({ field }) => (
          <FormItem className="content-start">
            <FormLabel>Quantidade</FormLabel>
            <FormControl>
              <Input
                type="number"
                className="tabular-nums"
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={Number.isNaN(field.value) ? '' : field.value}
                onChange={(event) => {
                  field.onChange(event.target.valueAsNumber);
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <MoneyField name="averagePrice" label="Preço médio (R$)" />
      <MoneyField name="costs" label="Custos (R$)" />
    </div>
  );
}

/** DEV-04: o ticker de uma compra fora da recomendação. */
export function TickerField() {
  const { control } = useFormContext<PurchaseValues>();
  return (
    <FormField
      control={control}
      name="ticker"
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>Ticker</FormLabel>
          <FormControl>
            <Input autoCapitalize="characters" {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
