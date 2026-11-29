import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type UseFormReturn, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import {
  type CreatePortfolioPlanRequest,
  CreatePortfolioPlanRequestSchema,
  type PortfolioPlanDto,
} from '@mf/contracts';

import { useCreatePortfolioPlan } from '../api/mutations';
import { AcknowledgementTerm } from './acknowledgement-term';
import {
  AcknowledgementField,
  MoneyField,
  PortfolioSizeField,
  StartDateField,
  SwitchField,
  TaxRegimeField,
  TrancheIntervalField,
} from './plan-form-fields';

import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { ApiError } from '@/lib/api-client';
import { formatIsoDate } from '@/lib/format';

type Values = CreatePortfolioPlanRequest;
type FieldName = keyof Values;

/** PLN-02. */
const BOOK_GUIDANCE =
  'O livro recomenda manter 20 a 30 ações (p. 102), comprando 5 a 7 a cada 2–3 meses (p. 104)';

/** Só a forma é validada aqui; as faixas ficam no domínio, que responde 422 (PLN-03 a PLN-06). */
function shapeErrorOf(issue: { readonly code?: string; readonly format?: string }): string {
  if (issue.format === 'date') return 'Informe a data de início.';
  if (issue.code === 'invalid_format') {
    return 'Informe um valor em reais, com ponto para separar os decimais.';
  }
  return 'Informe um número inteiro.';
}

/** Os códigos que a API devolve para um campo só; os demais vão para o toast. */
const FIELD_OF_CODE: Readonly<Record<string, FieldName>> = {
  PORTFOLIO_INVALID_SIZE: 'targetPortfolioSize',
  PORTFOLIO_INVALID_COMBINATION: 'trancheIntervalMonths',
};

/** PLN-01: os padrões do formulário, com a data de início em hoje (do navegador). */
function defaultValuesFor(today: Date): Values {
  return {
    totalCapital: '',
    targetPortfolioSize: 30,
    trancheIntervalMonths: 2,
    startDate: formatIsoDate(today),
    taxRegime: 'BR',
    additionalContributionPerReplacement: '0.00',
    keepIfStillTopRanked: true,
    allowFractionalShares: true,
    isAcknowledged: false,
  };
}

function showFailure(form: UseFormReturn<Values>, error: Error) {
  const code = error instanceof ApiError ? error.problem?.code : undefined;
  const field = code === undefined ? undefined : FIELD_OF_CODE[code];
  if (field === undefined) {
    toast.error(error.message);
    return;
  }
  form.setError(field, { message: error.message }, { shouldFocus: true });
}

type Props = { readonly onCreated: (plan: PortfolioPlanDto) => void };

/** RF-CAR-01 e RF-EDU-02: parâmetros do plano e termo de ciência. */
export function PlanForm({ onCreated }: Props) {
  const form = useForm<Values>({
    resolver: zodResolver(CreatePortfolioPlanRequestSchema, { error: shapeErrorOf }),
    defaultValues: defaultValuesFor(new Date()),
  });
  const create = useCreatePortfolioPlan();
  const isAcknowledged = useWatch({ control: form.control, name: 'isAcknowledged' });

  const submit = form.handleSubmit((values) => {
    create.mutate(values, {
      onSuccess: onCreated,
      onError: (error) => {
        showFailure(form, error);
      },
    });
  });

  return (
    <Form {...form}>
      <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-6">
        <p className="text-body-md text-muted-foreground">{BOOK_GUIDANCE}</p>
        <div className="grid gap-6 md:grid-cols-2">
          <MoneyField name="totalCapital" label="Capital total (R$)" />
          <PortfolioSizeField />
          <TrancheIntervalField />
          <StartDateField />
          <TaxRegimeField />
          <MoneyField
            name="additionalContributionPerReplacement"
            label="Aporte adicional por reposição (R$)"
          />
          <SwitchField name="keepIfStillTopRanked" label="Manter se ainda no topo" />
          <SwitchField name="allowFractionalShares" label="Permite fracionário" />
        </div>
        <AcknowledgementTerm />
        <AcknowledgementField />
        <div>
          <Button type="submit" disabled={!isAcknowledged || create.isPending}>
            Criar plano
          </Button>
        </div>
      </form>
    </Form>
  );
}
