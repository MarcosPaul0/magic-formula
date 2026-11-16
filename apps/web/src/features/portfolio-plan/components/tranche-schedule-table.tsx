import { Link } from 'react-router';

import type { TrancheStatusDto, TrancheSummaryDto } from '@mf/contracts';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, formatInteger, formatMoney } from '@/lib/format';

/** SCH-10. */
const STATUS_LABEL: Readonly<Record<TrancheStatusDto, string>> = {
  PENDING: 'Pendente',
  RECOMMENDED: 'Recomendado',
  PURCHASED: 'Comprado',
};

type Props = { readonly tranches: readonly TrancheSummaryDto[] };

/** RF-CAR-02: os lotes na ordem da API; cada um abre `/carteira/lotes/:n` (WEB-02). */
export function TrancheScheduleTable({ tranches }: Props) {
  return (
    <Table aria-label="Cronograma de lotes">
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Lote</TableHead>
          <TableHead scope="col">Data prevista</TableHead>
          <TableHead scope="col" className="text-right">
            Ações
          </TableHead>
          <TableHead scope="col" className="text-right">
            Capital
          </TableHead>
          <TableHead scope="col">Situação</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tranches.map((tranche) => (
          <TableRow key={tranche.number}>
            <TableCell>
              <Link
                to={`/carteira/lotes/${String(tranche.number)}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                {`Lote ${String(tranche.number)}`}
              </Link>
            </TableCell>
            <TableCell className="tabular-nums">{formatDate(tranche.scheduledDate)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatInteger(tranche.size)}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatMoney(tranche.capital)}
            </TableCell>
            <TableCell>{STATUS_LABEL[tranche.status]}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
