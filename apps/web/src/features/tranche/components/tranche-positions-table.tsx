import type { ReactNode } from 'react';

import type { PositionDto } from '@mf/contracts';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, formatInteger, formatMoney } from '@/lib/format';

const NUMBER_HEADERS = ['Quantidade', 'Preço médio', 'Custos'] as const;

type Props = {
  readonly positions: readonly PositionDto[];
  readonly renderActions: (position: PositionDto) => ReactNode;
};

/** BUY-01 e BUY-04: as compras confirmadas do lote, cada uma editável. */
export function TranchePositionsTable({ positions, renderActions }: Props) {
  return (
    <Table aria-label="Compras confirmadas">
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Ticker</TableHead>
          <TableHead scope="col">Data da compra</TableHead>
          {NUMBER_HEADERS.map((header) => (
            <TableHead key={header} scope="col" className="text-right">
              {header}
            </TableHead>
          ))}
          <TableHead scope="col">Venda prevista</TableHead>
          <TableHead scope="col">Ações</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {positions.map((position) => (
          <TableRow key={position.id}>
            <TableCell className="font-semibold">{position.ticker}</TableCell>
            <TableCell className="tabular-nums">{formatDate(position.purchaseDate)}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatInteger(position.quantity)}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatMoney(position.averagePrice)}
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatMoney(position.costs)}</TableCell>
            <TableCell className="tabular-nums">{formatDate(position.plannedSaleDate)}</TableCell>
            <TableCell>{renderActions(position)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
