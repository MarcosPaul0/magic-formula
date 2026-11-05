import { useId } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';

import type { CompanyCalculationDto } from '@mf/contracts';

import { LATEST_SNAPSHOT, useCompanyCalculation, usePositionHistory } from '../api/queries';
import { CalculationMemory } from '../components/calculation-memory';
import { PositionHistoryTable } from '../components/position-history-table';
import {
  CompanyCalculationSkeleton,
  CompanyOutOfRanking,
  RankingError,
} from '../components/ranking-states';

import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api-client';
import { formatDate } from '@/lib/format';

const SNAPSHOT_PARAM = 'snapshot';
const COMPANY_NOT_FOUND_CODE = 'RANKED_COMPANY_NOT_FOUND';

function isOutOfRanking(error: Error): boolean {
  return error instanceof ApiError && error.problem?.code === COMPANY_NOT_FOUND_CODE;
}

function rankingLink(idOrLatest: string): string {
  if (idOrLatest === LATEST_SNAPSHOT) return '/ranking';
  return `/ranking?${SNAPSHOT_PARAM}=${encodeURIComponent(idOrLatest)}`;
}

function CompanyCalculation({ calculation }: { readonly calculation: CompanyCalculationDto }) {
  const { snapshot, company } = calculation;
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-title-lg font-normal">
          {company.ticker} · {company.name}
        </h1>
        <p className="text-body-sm text-muted-foreground">
          Ranking de {formatDate(snapshot.asOf)} · versão {snapshot.algorithmVersion}
        </p>
      </div>
      <CalculationMemory company={company} />
    </>
  );
}

/** HIS-01: carrega à parte, para a memória não esperar pelo histórico. */
function PositionHistory({ ticker }: { readonly ticker: string }) {
  const titleId = useId();
  const history = usePositionHistory(ticker);
  function renderHistory() {
    if (history.isPending) return <Skeleton className="h-24 w-full" />;
    if (history.isSuccess) return <PositionHistoryTable entries={history.data} />;
    return (
      <RankingError
        title="Não foi possível carregar o histórico"
        detail={history.error.message}
        onRetry={() => {
          void history.refetch();
        }}
      />
    );
  }
  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-col gap-3">
      <h2 id={titleId} className="text-title-md">
        Histórico de posição
      </h2>
      {renderHistory()}
    </section>
  );
}

/** RF-IND-05: `/ranking/:ticker`, no snapshot de `?snapshot=<id>` ou no mais recente. */
export function CompanyCalculationPage() {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const ticker = (params.ticker ?? '').toUpperCase();
  const idOrLatest = searchParams.get(SNAPSHOT_PARAM) ?? LATEST_SNAPSHOT;
  const calculation = useCompanyCalculation(idOrLatest, ticker);

  function renderCalculation() {
    if (calculation.isPending) return <CompanyCalculationSkeleton />;
    if (calculation.isSuccess) return <CompanyCalculation calculation={calculation.data} />;
    if (isOutOfRanking(calculation.error)) return <CompanyOutOfRanking ticker={ticker} />;
    return (
      <RankingError
        title="Não foi possível carregar a memória de cálculo"
        detail={calculation.error.message}
        onRetry={() => {
          void calculation.refetch();
        }}
      />
    );
  }

  return (
    <section
      data-testid="company-calculation-page"
      className="flex min-w-0 flex-col gap-6 p-4 md:p-8"
    >
      <Link
        to={rankingLink(idOrLatest)}
        className="text-body-sm text-primary underline-offset-4 hover:underline"
      >
        ← Ranking
      </Link>
      {renderCalculation()}
      <PositionHistory ticker={ticker} />
    </section>
  );
}
