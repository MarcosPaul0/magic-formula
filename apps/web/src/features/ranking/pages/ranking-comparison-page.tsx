import { useSearchParams } from 'react-router';

import type { RankingSnapshotSummaryDto } from '@mf/contracts';

import { type ComparisonPair, useRankingComparison, useRankingSnapshots } from '../api/queries';
import { RankingComparison } from '../components/ranking-comparison';
import { RankingError, RankingSkeleton } from '../components/ranking-states';
import { SnapshotSelect } from '../components/snapshot-select';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';

const FROM_PARAM = 'de';
const TO_PARAM = 'para';
const MIN_SNAPSHOTS = 2;

/** Sem parâmetros, compara o penúltimo com o último ranking calculado (SNP-12: mais recente antes). */
function chosenPair(
  searchParams: URLSearchParams,
  snapshots: readonly RankingSnapshotSummaryDto[],
): ComparisonPair {
  return {
    fromId: searchParams.get(FROM_PARAM) ?? snapshots[1]?.id ?? '',
    toId: searchParams.get(TO_PARAM) ?? snapshots[0]?.id ?? '',
  };
}

function ComparisonResult({ pair }: { readonly pair: ComparisonPair }) {
  const isSameSnapshot = pair.fromId === pair.toId;
  // CMP-05: o mesmo snapshot dos dois lados não chega à API.
  const comparison = useRankingComparison(isSameSnapshot ? null : pair);
  if (isSameSnapshot) {
    return (
      <Alert>
        <AlertDescription>Escolha dois rankings diferentes</AlertDescription>
      </Alert>
    );
  }
  if (comparison.isPending) return <RankingSkeleton />;
  if (comparison.isSuccess) return <RankingComparison comparison={comparison.data} />;
  return (
    <RankingError
      title="Não foi possível comparar os rankings"
      detail={comparison.error.message}
      onRetry={() => {
        void comparison.refetch();
      }}
    />
  );
}

function NotEnoughSnapshots() {
  return (
    <Card>
      <CardContent>
        <p className="text-body-md">É preciso ter dois rankings calculados para comparar</p>
      </CardContent>
    </Card>
  );
}

function Comparison({ snapshots }: { readonly snapshots: readonly RankingSnapshotSummaryDto[] }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const pair = chosenPair(searchParams, snapshots);
  // CMP-08: os dois ids vão para a URL, que é de onde a comparação abre.
  const choose = (next: ComparisonPair) => {
    setSearchParams({ [FROM_PARAM]: next.fromId, [TO_PARAM]: next.toId });
  };
  return (
    <>
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-caption text-muted-foreground">De</span>
          <SnapshotSelect
            label="Comparar de"
            snapshots={snapshots}
            selectedId={pair.fromId}
            onSelect={(fromId) => {
              choose({ ...pair, fromId });
            }}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-caption text-muted-foreground">Para</span>
          <SnapshotSelect
            label="Comparar para"
            snapshots={snapshots}
            selectedId={pair.toId}
            onSelect={(toId) => {
              choose({ ...pair, toId });
            }}
          />
        </div>
      </div>
      <ComparisonResult pair={pair} />
    </>
  );
}

/** RF-RNK-03 CA2: `/ranking/comparacao?de=<id>&para=<id>`. */
export function RankingComparisonPage() {
  const snapshots = useRankingSnapshots();

  function renderContent() {
    if (snapshots.isPending) return <RankingSkeleton />;
    if (!snapshots.isSuccess) {
      return (
        <RankingError
          detail={snapshots.error.message}
          onRetry={() => {
            void snapshots.refetch();
          }}
        />
      );
    }
    if (snapshots.data.length < MIN_SNAPSHOTS) return <NotEnoughSnapshots />;
    return <Comparison snapshots={snapshots.data} />;
  }

  return (
    <section
      data-testid="ranking-comparison-page"
      className="flex min-w-0 flex-col gap-6 p-4 md:p-8"
    >
      <h1 className="text-title-lg font-normal">Comparar rankings</h1>
      {renderContent()}
    </section>
  );
}
