import { ArrowLeftIcon } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import type { TrancheDto } from '@mf/contracts';

import { useGenerateRecommendation } from '../api/mutations';
import { useTranche } from '../api/queries';
import { RecommendationTable } from '../components/recommendation-table';
import { TrancheActions } from '../components/tranche-actions';
import { TrancheError, TrancheSkeleton } from '../components/tranche-states';
import { TrancheSummary } from '../components/tranche-summary';
import { TrancheWarnings } from '../components/tranche-warnings';

/** WEB-05: a falha ao carregar vai também para o toast, com o `detail`. */
function useToastOnError(error: Error | null) {
  useEffect(() => {
    if (error) toast.error(error.message);
  }, [error]);
}

function TrancheContent({ tranche }: { readonly tranche: TrancheDto }) {
  const generate = useGenerateRecommendation(tranche.number);
  return (
    <>
      <TrancheSummary tranche={tranche} />
      <TrancheWarnings tranche={tranche} />
      <TrancheActions
        tranche={tranche}
        isGenerating={generate.isPending}
        onGenerate={() => {
          generate.mutate();
        }}
      />
      {tranche.recommendation !== null && (
        <section aria-labelledby="recommendation-title" className="flex min-w-0 flex-col gap-4">
          <h2 id="recommendation-title" className="text-title-md">
            Recomendação
          </h2>
          <RecommendationTable recommendation={tranche.recommendation} capital={tranche.capital} />
        </section>
      )}
    </>
  );
}

/** RF-CAR-03: `/carteira/lotes/:n`, onde gerar, exportar e confirmar acontecem (WEB-02). */
export function TranchePage() {
  const trancheNumber = Number(useParams().n);
  const tranche = useTranche(trancheNumber);
  useToastOnError(tranche.error);

  function renderContent() {
    if (tranche.isPending) return <TrancheSkeleton />;
    if (tranche.isError) {
      return (
        <TrancheError
          detail={tranche.error.message}
          onRetry={() => {
            void tranche.refetch();
          }}
        />
      );
    }
    return <TrancheContent tranche={tranche.data} />;
  }

  return (
    <section data-testid="tranche-page" className="flex min-w-0 flex-col gap-6 p-4 md:p-8">
      <Link
        to="/carteira"
        className="flex w-fit items-center gap-2 text-body-sm text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Voltar para a carteira
      </Link>
      <h1 className="text-title-lg font-normal">{`Lote ${String(trancheNumber)}`}</h1>
      {renderContent()}
    </section>
  );
}
