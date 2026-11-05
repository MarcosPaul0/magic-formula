import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { type CalculateRankingRequest, CalculateRankingRequestSchema } from '@mf/contracts';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

const INVALID_DATE = 'Informe a data-base como DD/MM/AAAA';

type Props = {
  readonly isPending: boolean;
  readonly onCalculate: (request: CalculateRankingRequest) => void;
};

/** WEB-12: data-base vazia vale o último pregão importado (SNP-10). */
export function CalculateRankingForm({ isPending, onCalculate }: Props) {
  const form = useForm<CalculateRankingRequest>({
    resolver: zodResolver(CalculateRankingRequestSchema, { error: () => INVALID_DATE }),
    defaultValues: {},
  });
  const submit = form.handleSubmit((request) => {
    onCalculate(request);
  });

  return (
    <Form {...form}>
      <form onSubmit={(event) => void submit(event)} className="flex flex-wrap items-end gap-3">
        <FormField
          control={form.control}
          name="asOf"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Data-base do cálculo</FormLabel>
              <FormControl>
                <Input
                  type="date"
                  className="w-44 tabular-nums"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value ?? ''}
                  onChange={(event) => {
                    field.onChange(event.target.value === '' ? undefined : event.target.value);
                  }}
                />
              </FormControl>
              <FormDescription className="text-caption">Vazia: último pregão</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        {/* O botão desabilitado barra o segundo clique enquanto o cálculo roda (Edge Cases). */}
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Calculando…' : 'Calcular ranking'}
        </Button>
      </form>
    </Form>
  );
}
