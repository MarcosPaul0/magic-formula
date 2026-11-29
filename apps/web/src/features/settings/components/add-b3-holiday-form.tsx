import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { type AddB3HolidayRequest, AddB3HolidayRequestSchema } from '@mf/contracts';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

/** Só a forma é validada aqui; fim de semana e repetido ficam com a API (HOL-04, HOL-05). */
function shapeErrorOf(issue: { readonly path?: readonly PropertyKey[] | undefined }): string {
  return issue.path?.[0] === 'date' ? 'Informe a data do feriado.' : 'Informe a descrição.';
}

type Props = {
  readonly isAdding: boolean;
  readonly onAdd: (request: AddB3HolidayRequest) => Promise<unknown>;
};

/** HOL-02: inclui uma data com descrição. */
export function AddB3HolidayForm({ isAdding, onAdd }: Props) {
  const form = useForm<AddB3HolidayRequest>({
    resolver: zodResolver(AddB3HolidayRequestSchema, { error: shapeErrorOf }),
    defaultValues: { date: '', description: '' },
  });

  const submit = form.handleSubmit(async (values) => {
    try {
      await onAdd(values);
      form.reset();
    } catch {
      // O toast global já mostra o `detail` da recusa (HOL-04, HOL-05); o formulário fica como está.
    }
  });

  return (
    <Form {...form}>
      <form
        onSubmit={(event) => void submit(event)}
        noValidate
        aria-label="Incluir feriado"
        className="grid items-start gap-4 sm:grid-cols-[auto_1fr_auto]"
      >
        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Data</FormLabel>
              <FormControl>
                <Input type="date" className="tabular-nums" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descrição</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isAdding} className="sm:mt-6">
          Incluir feriado
        </Button>
      </form>
    </Form>
  );
}
