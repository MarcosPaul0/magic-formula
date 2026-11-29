import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import {
  type ScreeningParameterDescription,
  type ScreeningParametersResponse,
  type UpdateScreeningParametersRequest,
  UpdateScreeningParametersRequestSchema,
} from '@mf/contracts';

import { useRestoreScreeningParameters, useSaveScreeningParameters } from '../api/mutations';
import {
  DecimalParameterField,
  IntegerParameterField,
  MarketCapParameterField,
  SectorsParameterField,
  SwitchParameterField,
} from './screening-parameter-fields';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

/** Só a forma é validada aqui; as faixas ficam no domínio, que responde 422 (CFG-03). */
const INVALID_VALUE = 'Informe um número válido, com ponto para separar os decimais.';

function ParameterField({ description }: { readonly description: ScreeningParameterDescription }) {
  switch (description.name) {
    case 'minMarketCap':
      return <MarketCapParameterField description={description} />;
    case 'minDailyLiquidity':
      return <DecimalParameterField name={description.name} description={description} />;
    case 'liquidityWindowSessions':
    case 'maxStatementAgeDays':
    case 'recentResultsDays':
    case 'maxSessionsWithoutTrade':
      return <IntegerParameterField name={description.name} description={description} />;
    case 'excludedSectors':
      return <SectorsParameterField description={description} />;
    case 'blockRecentResults':
    case 'floorNegativeWorkingCapital':
    case 'includeLeasesInDebt':
    case 'includeMinorityInterestInEv':
    case 'excludeJudicialRecovery':
      return <SwitchParameterField name={description.name} description={description} />;
  }
}

type Props = { readonly parameters: ScreeningParametersResponse };

/** RF-CFG-01: cada parâmetro mostra o que a API descreve (CFG-10). */
export function ScreeningParametersForm({ parameters }: Props) {
  const form = useForm<UpdateScreeningParametersRequest>({
    resolver: zodResolver(UpdateScreeningParametersRequestSchema, { error: () => INVALID_VALUE }),
    defaultValues: parameters.values,
  });
  const save = useSaveScreeningParameters();
  const restore = useRestoreScreeningParameters();
  const failure = save.error ?? restore.error;
  const isBusy = save.isPending || restore.isPending;

  const submit = form.handleSubmit((values) => {
    restore.reset();
    save.mutate(values, {
      onSuccess: (saved) => {
        form.reset(saved.values);
        toast.success('Parâmetros salvos.');
      },
    });
  });

  function restoreDefaults() {
    save.reset();
    restore.mutate(undefined, {
      onSuccess: (restored) => {
        form.reset(restored.values);
        toast.success('Padrões do livro restaurados.');
      },
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-6">
        <div className="grid gap-6 md:grid-cols-2">
          {parameters.parameters.map((description) => (
            <ParameterField key={description.name} description={description} />
          ))}
        </div>
        {failure && (
          <Alert role="alert">
            <AlertTitle>Não foi possível salvar</AlertTitle>
            <AlertDescription>{failure.message}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={isBusy}>
            Salvar
          </Button>
          <Button type="button" variant="secondary" disabled={isBusy} onClick={restoreDefaults}>
            Restaurar padrões do livro
          </Button>
        </div>
      </form>
    </Form>
  );
}
