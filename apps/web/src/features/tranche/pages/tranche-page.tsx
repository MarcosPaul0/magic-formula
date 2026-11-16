import { ArrowLeftIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import type { PositionDto, RecommendationItemDto, TrancheDto } from '@mf/contracts';

import {
  useAcceptSubstitute,
  useAddOffListPurchase,
  useConfirmPurchase,
  useConfirmSuggested,
  useEditPurchase,
  useGenerateRecommendation,
  useMarkNotBought,
} from '../api/mutations';
import { useTranche } from '../api/queries';
import { DeviationAlert } from '../components/deviation-alert';
import { OffListPurchaseDialog } from '../components/off-list-purchase-dialog';
import { PurchaseDialog } from '../components/purchase-dialog';
import { RecommendationTable } from '../components/recommendation-table';
import { SubstituteOffer } from '../components/substitute-offer';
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

type DeviationProps = { readonly trancheNumber: number; readonly onDeviation: () => void };

/** DEV-01: "Não comprei" registra o desvio; a substituta chega com o lote relido (DEV-02). */
function NotBoughtButton({
  trancheNumber,
  ticker,
  onDeviation,
}: DeviationProps & { readonly ticker: string }) {
  const markNotBought = useMarkNotBought(trancheNumber);
  return (
    <Button
      size="sm"
      variant="secondary"
      aria-label={`Não comprei ${ticker}`}
      disabled={markNotBought.isPending}
      onClick={() => {
        markNotBought.mutate(ticker, { onSuccess: onDeviation });
      }}
    >
      Não comprei
    </Button>
  );
}

function OpenItemActions({
  trancheNumber,
  item,
  onDeviation,
}: DeviationProps & { readonly item: RecommendationItemDto }) {
  if (item.status !== 'OPEN') return null;
  return (
    <div className="flex gap-2">
      <ConfirmItemDialog trancheNumber={trancheNumber} item={item} />
      <NotBoughtButton
        trancheNumber={trancheNumber}
        ticker={item.ticker}
        onDeviation={onDeviation}
      />
    </div>
  );
}

/** DEV-04: a compra fora da lista também é desvio e mostra o alerta. */
function OffListPurchase({ trancheNumber, onDeviation }: DeviationProps) {
  const addOffList = useAddOffListPurchase(trancheNumber);
  return (
    <OffListPurchaseDialog
      onSubmit={async (values) => {
        await addOffList.mutateAsync(values);
        onDeviation();
      }}
    />
  );
}

function SubstituteOfferCard({ tranche }: { readonly tranche: TrancheDto }) {
  const accept = useAcceptSubstitute(tranche.number);
  const offer = tranche.substituteOffer;
  if (offer?.substituteFor == null) return null;
  const skippedTicker = offer.substituteFor;
  return (
    <SubstituteOffer
      offer={offer}
      isAccepting={accept.isPending}
      onAccept={() => {
        accept.mutate(skippedTicker);
      }}
    />
  );
}

function RecommendationSection({ tranche }: { readonly tranche: TrancheDto }) {
  const [isDeviationShown, setIsDeviationShown] = useState(false);
  const { recommendation } = tranche;
  if (recommendation === null) return null;
  const hasOpenItems = recommendation.items.some((item) => item.status === 'OPEN');
  const showDeviation = () => {
    setIsDeviationShown(true);
  };
  return (
    <section aria-labelledby="recommendation-title" className="flex min-w-0 flex-col gap-4">
      <h2 id="recommendation-title" className="text-title-md">
        Recomendação
      </h2>
      {isDeviationShown && <DeviationAlert />}
      <SubstituteOfferCard tranche={tranche} />
      <RecommendationTable
        recommendation={recommendation}
        capital={tranche.capital}
        renderActions={(item) => (
          <OpenItemActions trancheNumber={tranche.number} item={item} onDeviation={showDeviation} />
        )}
      />
      <div className="flex flex-wrap gap-2">
        {hasOpenItems && <ConfirmSuggestedButton trancheNumber={tranche.number} />}
        <OffListPurchase trancheNumber={tranche.number} onDeviation={showDeviation} />
      </div>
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
