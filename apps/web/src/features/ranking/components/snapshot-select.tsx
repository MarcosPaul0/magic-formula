import type { RankingSnapshotSummaryDto } from '@mf/contracts';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatDate, formatDateTime } from '@/lib/format';

function optionLabel(summary: RankingSnapshotSummaryDto): string {
  return `${formatDate(summary.asOf)} · calculado em ${formatDateTime(summary.createdAt)}`;
}

type Props = {
  readonly snapshots: readonly RankingSnapshotSummaryDto[];
  readonly selectedId: string;
  readonly onSelect: (snapshotId: string) => void;
  readonly label?: string;
};

/** WEB-11: os snapshots guardados, do mais recente para o mais antigo (SNP-12). */
export function SnapshotSelect({
  snapshots,
  selectedId,
  onSelect,
  label = 'Ranking calculado',
}: Props) {
  return (
    <Select value={selectedId} onValueChange={onSelect}>
      <SelectTrigger aria-label={label} className="w-full max-w-full sm:w-80">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {snapshots.map((summary) => (
          <SelectItem key={summary.id} value={summary.id}>
            {optionLabel(summary)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
