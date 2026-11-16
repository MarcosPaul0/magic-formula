import { ArrowLeftIcon } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import type { PositionDto, RecommendationItemDto, TrancheDto } from '@mf/contracts';

import {
  useConfirmPurchase,
  useConfirmSuggested,
  useEditPurchase,
  useGenerateRecommendation,
} from '../api/mutations';
import { useTranche } from '../api/queries';
import { PurchaseDialog } from '../components/purchase-dialog';
import { RecommendationTable } from '../components/recommendation-table';
import { TrancheActions } from '../components/tranche-actions';
import { TranchePositionsTable } from '../components/tranche-positions-table';
import { TrancheError, TrancheSkeleton } from '../components/tranche-states';
import { TrancheSummary } from '../components/tranche-summary';
import { TrancheWarnings } from '../components/tranche-warnings';
import { suggestedPurchase } from '../lib/purchase-form';

import { Button } from '@/components/ui/button';

/** WEB-05: a falha ao carregar vai também para o toast, com o `detail`. */
function useToastOnError(error: Error | null) {
  useEffect(() => {
    if (error) toast.error(error.message);
  }, [error]);
}

function ConfirmItemDialog({
  trancheNumber,
  item,
}: {
  readonly trancheNumber: number;
  readonly item: RecommendationItemDto;
}) {
  const confirm = useConfirmPurchase(trancheNumber);
  return (
    <PurchaseDialog
      title={`Confirmar compra de ${item.ticker}`}
      description="Informe o que você comprou de fato na corretora."
      submitLabel="Confirmar compra"
      defaultValues={suggestedPurchase(item, new Date())}
      trigger={
        <Button size="sm" aria-label={`Confirmar compra de ${item.ticker}`}>
          Confirmar
        </Button>
      }
      onSubmit={(values) => confirm.mutateAsync(values)}
    />
  );
}

function EditPositionDialog({
  trancheNumber,
  position,
}: {
  readonly trancheNumber: number;
  readonly position: PositionDto;
}) {
  const edit = useEditPurchase(trancheNumber);
  return (
    <PurchaseDialog
      title={`Editar compra de ${position.ticker}`}
      description="A data de venda prevista é recalculada a partir da nova data da compra."
      submitLabel="Salvar compra"
      defaultValues={position}
      trigger={
        <Button size="sm" variant="secondary" aria-label={`Editar compra de ${position.ticker}`}>
          Editar
        </Button>
      }
      onSubmit={({ purchaseDate, quantity, averagePrice, costs }) =>
        edit.mutateAsync({
          positionId: position.id,
          request: { purchaseDate, quantity, averagePrice, costs },
        })
      }
    />
  );
}

function ConfirmSuggestedButton({ trancheNumber }: { readonly trancheNumber: number }) {
  const confirmSuggested = useConfirmSuggested(trancheNumber);
  return (
    <Button
      disabled={confirmSuggested.isPending}
      onClick={() => {
        confirmSuggested.mutate();
      }}
    >
      Confirmar lote com os valores sugeridos
    </Button>
  );
}

function RecommendationSection({ tranche }: { readonly tranche: TrancheDto }) {
  const { recommendation } = tranche;
  if (recommendation === null) return null;
  const hasOpenItems = recommendation.items.some((item) => item.status === 'OPEN');
  return (
    <section aria-labelledby="recommendation-title" className="flex min-w-0 flex-col gap-4">
      <h2 id="recommendation-title" className="text-title-md">
        Recomendação
      </h2>
      <RecommendationTable
        recommendation={recommendation}
        capital={tranche.capital}
        renderActions={(item) =>
          item.status === 'OPEN' && <ConfirmItemDialog trancheNumber={tranche.number} item={item} />
        }
      />
      {hasOpenItems && (
        <div>
          <ConfirmSuggestedButton trancheNumber={tranche.number} />
        </div>
      )}
    </section>
  );
}

function PositionsSection({ tranche }: { readonly tranche: TrancheDto }) {
  if (tranche.positions.length === 0) return null;
  return (
    <section aria-labelledby="positions-title" className="flex min-w-0 flex-col gap-4">
      <h2 id="positions-title" className="text-title-md">
        Compras confirmadas
      </h2>
      <TranchePositionsTable
        positions={tranche.positions}
        renderActions={(position) => (
          <EditPositionDialog trancheNumber={tranche.number} position={position} />
        )}
      />
    </section>
  );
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
      <RecommendationSection tranche={tranche} />
      <PositionsSection tranche={tranche} />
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
