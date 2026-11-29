import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';

import type { CalculateRankingRequest, RankingSnapshotDto } from '@mf/contracts';

import { type CalculatedRanking, useCalculateRanking } from '../api/mutations';
import { LATEST_SNAPSHOT, useRankingSnapshot, useRankingSnapshots } from '../api/queries';
import { CalculateRankingForm } from '../components/calculate-ranking-form';
import { RankingHeader } from '../components/ranking-header';
import { RankingEmpty, RankingError, RankingSkeleton } from '../components/ranking-states';
import { RankingTable } from '../components/ranking-table';
import { SnapshotSelect } from '../components/snapshot-select';

import { ApiError } from '@/lib/api-client';
import { formatDateOfInstant } from '@/lib/format';

const SNAPSHOT_PARAM = 'snapshot';
const SNAPSHOT_NOT_FOUND_CODE = 'RANKING_SNAPSHOT_NOT_FOUND';

function isNoSnapshotYet(error: Error, idOrLatest: string): boolean {
  return (
    idOrLatest === LATEST_SNAPSHOT &&
    error instanceof ApiError &&
    error.problem?.code === SNAPSHOT_NOT_FOUND_CODE
  );
}

/** WEB-13. */
function reusedMessage(snapshot: RankingSnapshotDto): string {
  return `Os dados não mudaram: este é o mesmo ranking de ${formatDateOfInstant(snapshot.createdAt)}`;
}

function SnapshotPicker({
  selectedId,
  onSelect,
}: {
  readonly selectedId: string;
  readonly onSelect: (snapshotId: string) => void;
}) {
  const snapshots = useRankingSnapshots();
  if (!snapshots.isSuccess || snapshots.data.length === 0) return null;
  return <SnapshotSelect snapshots={snapshots.data} selectedId={selectedId} onSelect={onSelect} />;
}

function RankingContent({
  snapshot,
  onSelect,
}: {
  readonly snapshot: RankingSnapshotDto;
  readonly onSelect: (snapshotId: string) => void;
}) {
  return (
    <>
      <SnapshotPicker selectedId={snapshot.id} onSelect={onSelect} />
      <RankingHeader snapshot={snapshot} />
      <RankingTable snapshotId={snapshot.id} companies={snapshot.companies} />
    </>
  );
}

/** RF-RNK-02: `/ranking`, com o snapshot da query `?snapshot=<id>` ou o mais recente. */
export function RankingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const idOrLatest = searchParams.get(SNAPSHOT_PARAM) ?? LATEST_SNAPSHOT;
  const snapshot = useRankingSnapshot(idOrLatest);
  const calculation = useCalculateRanking();

  const showSnapshot = (snapshotId: string) => {
    setSearchParams({ [SNAPSHOT_PARAM]: snapshotId });
  };
  // WEB-14: a falha vai para o toast global com o `detail`, e a tela fica como estava.
  const calculate = (request: CalculateRankingRequest) => {
    calculation.mutate(request, {
      onSuccess: ({ snapshot: calculated, isReused }: CalculatedRanking) => {
        showSnapshot(calculated.id);
        if (isReused) toast(reusedMessage(calculated));
      },
    });
  };

  function renderContent() {
    if (snapshot.isPending) return <RankingSkeleton />;
    if (snapshot.isSuccess)
      return <RankingContent snapshot={snapshot.data} onSelect={showSnapshot} />;
    if (isNoSnapshotYet(snapshot.error, idOrLatest)) return <RankingEmpty />;
    return (
      <RankingError
        detail={snapshot.error.message}
        onRetry={() => {
          void snapshot.refetch();
        }}
      />
    );
  }

  return (
    <section data-testid="ranking-page" className="flex min-w-0 flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-lg font-normal">Ranking</h1>
          <Link
            to="/ranking/comparacao"
            className="text-body-sm text-primary underline-offset-4 hover:underline"
          >
            Comparar rankings
          </Link>
        </div>
        <CalculateRankingForm isPending={calculation.isPending} onCalculate={calculate} />
      </div>
      {renderContent()}
    </section>
  );
}
