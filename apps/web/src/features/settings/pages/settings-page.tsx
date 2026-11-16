import { useScreeningParameters } from '../api/queries';
import { B3HolidaysSection } from '../components/b3-holidays-section';
import { ScreeningParametersForm } from '../components/screening-parameters-form';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

function ScreeningParametersSection() {
  const parameters = useScreeningParameters();
  if (parameters.isPending) {
    return (
      <div role="status" aria-label="Carregando os parâmetros" className="flex flex-col gap-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }
  if (parameters.isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Alert role="alert">
          <AlertTitle>Não foi possível carregar os parâmetros</AlertTitle>
          <AlertDescription>{parameters.error.message}</AlertDescription>
        </Alert>
        <Button
          variant="secondary"
          onClick={() => {
            void parameters.refetch();
          }}
        >
          Tentar novamente
        </Button>
      </div>
    );
  }
  return <ScreeningParametersForm parameters={parameters.data} />;
}

/** RF-CFG-01 e RF-CFG-02: `/configuracoes`. */
export function SettingsPage() {
  return (
    <section data-testid="settings-page" className="flex min-w-0 flex-col gap-6 p-4 md:p-8">
      <h1 className="text-title-lg font-normal">Configurações</h1>
      <section className="flex min-w-0 flex-col gap-4">
        <h2 className="text-title-md">Parâmetros de triagem</h2>
        <ScreeningParametersSection />
      </section>
      <B3HolidaysSection />
    </section>
  );
}
