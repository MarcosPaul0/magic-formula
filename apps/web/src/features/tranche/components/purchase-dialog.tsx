import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  PurchaseFormSchema,
  type PurchaseFormValues,
  purchaseShapeError,
} from '../lib/purchase-form';
import { PurchaseFields } from './purchase-fields';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';

type Props = {
  readonly title: string;
  readonly description: string;
  readonly submitLabel: string;
  readonly defaultValues: PurchaseFormValues;
  /** O botão que abre o diálogo. */
  readonly trigger: ReactNode;
  readonly onSubmit: (values: PurchaseFormValues) => Promise<unknown>;
  /** Campos antes dos da compra, como o ticker de uma compra fora da lista. */
  readonly children?: ReactNode;
};

/** BUY-01, BUY-04 e DEV-04: a compra; a recusa da API (BUY-05, BUY-08, DEV-05) fica no diálogo. */
export function PurchaseDialog({
  title,
  description,
  submitLabel,
  defaultValues,
  trigger,
  onSubmit,
  children,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const form = useForm<PurchaseFormValues>({
    resolver: zodResolver(PurchaseFormSchema, { error: purchaseShapeError }),
    defaultValues,
  });
  const serverError = form.formState.errors.root?.server?.message;

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      setIsOpen(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      form.setError('root.server', { message });
    }
  });

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (open) form.reset(defaultValues);
        setIsOpen(open);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
            {children}
            <PurchaseFields />
            {serverError !== undefined && (
              <Alert role="alert">
                <AlertDescription>{serverError}</AlertDescription>
              </Alert>
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="secondary">
                  Cancelar
                </Button>
              </DialogClose>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {submitLabel}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
