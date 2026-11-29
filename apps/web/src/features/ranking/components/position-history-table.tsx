import type { PositionHistoryEntryDto } from '@mf/contracts';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, formatDateTime, formatInteger } from '@/lib/format';

const RANK_COLUMNS = 3;

function RankCells({ entry }: { readonly entry: PositionHistoryEntryDto }) {
  if (!entry.isRanked || entry.finalPosition === null || entry.decile === null) {
    return (
      <TableCell colSpan={RANK_COLUMNS} className="text-muted-foreground">
        Fora do ranking
      </TableCell>
    );
  }
  return (
    <>
      <TableCell className="text-right tabular-nums">
        {formatInteger(entry.finalPosition)}
      </TableCell>
      <TableCell className="text-right tabular-nums">{formatInteger(entry.decile)}</TableCell>
      <TableCell>{entry.isTopRanked ? 'Sim' : 'Não'}</TableCell>
    </>
  );
}

type Props = { readonly entries: readonly PositionHistoryEntryDto[] };

/** RF-RNK-04: uma linha por snapshot, na ordem da API (HIS-03). */
export function PositionHistoryTable({ entries }: Props) {
  if (entries.length === 0) {
    return <p className="text-body-md">Nenhum ranking calculado ainda.</p>;
  }
  return (
    <Table aria-label="Histórico de posição">
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Data-base</TableHead>
          <TableHead scope="col">Calculado em</TableHead>
          <TableHead scope="col" className="text-right">
            Posição final
          </TableHead>
          <TableHead scope="col" className="text-right">
            Decil
          </TableHead>
          <TableHead scope="col">Top 30</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.snapshotId}>
            <TableCell className="tabular-nums">{formatDate(entry.asOf)}</TableCell>
            <TableCell className="tabular-nums">{formatDateTime(entry.createdAt)}</TableCell>
            <RankCells entry={entry} />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
