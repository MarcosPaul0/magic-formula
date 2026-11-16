import { useEffect } from 'react';
import { toast } from 'sonner';

import type { PortfolioPlanDto } from '@mf/contracts';

import { useDeletePortfolioPlan } from '../api/mutations';
import { usePortfolioPlan } from '../api/queries';
import { ActivePositionsTable } from '../components/active-positions-table';
import { DeletePlanDialog } from '../components/delete-plan-dialog';
import { MissingHolidaysWarning } from '../components/missing-holidays-warning';
import { PlanSummary } from '../components/plan-summary';
import { PortfolioEmpty, PortfolioError, PortfolioSkeleton } from '../components/portfolio-states';
import { TrancheScheduleTable } from '../components/tranche-schedule-table';

function PlanContent({ plan }: { readonly plan: PortfolioPlanDto }) {
  return (
    <>
      <MissingHolidaysWarning years={plan.yearsWithoutHolidays} />
      <PlanSummary plan={plan} />
      <section aria-labelledby="schedule-title" className="flex min-w-0 flex-col gap-4">
        <h2 id="schedule-title" className="text-title-md">
          Cronograma de lotes
        </h2>
        <TrancheScheduleTable tranches={plan.tranches} />
      </section>
      <section aria-labelledby="positions-title" className="flex min-w-0 flex-col gap-4">
        <h2 id="positions-title" className="text-title-md">
          Posições ativas
        </h2>
        <ActivePositionsTable positions={plan.positions} />
      </section>
    </>
  );
}

/** WEB-05: a falha ao carregar vai também para o toast, com o `detail`. */
function useToastOnError(error: Error | null) {
  useEffect(() => {
    if (error) toast.error(error.message);
  }, [error]);
}

/** RF-CAR-01: `/carteira`, com o plano, o cronograma e as posições, ou o convite a criar um. */
export function PortfolioPage() {
  const plan = usePortfolioPlan();
  const remove = useDeletePortfolioPlan();
  useToastOnError(plan.error);

  function renderContent() {
    if (plan.isPending) return <PortfolioSkeleton />;
    if (plan.isError) {
      return (
        <PortfolioError
          detail={plan.error.message}
          onRetry={() => {
            void plan.refetch();
          }}
        />
      );
    }
    if (plan.data === null) return <PortfolioEmpty />;
    return <PlanContent plan={plan.data} />;
  }

  return (
    <section data-testid="portfolio-page" className="flex min-w-0 flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title-lg font-normal">Carteira</h1>
        {plan.data?.canBeDeleted === true && (
          <DeletePlanDialog
            isDeleting={remove.isPending}
            onConfirm={() => {
              remove.mutate();
            }}
          />
        )}
      </div>
      {renderContent()}
    </section>
  );
}
