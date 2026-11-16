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

type Props = { readonly positions: readonly PositionDto[] };

/** BUY-09: as posições ativas, na ordem da API; só compras confirmadas (BUY-06). */
export function ActivePositionsTable({ positions }: Props) {
  if (positions.length === 0) {
    return <p className="text-body-md">Nenhuma posição ativa. Confirme as compras de um lote.</p>;
  }
  return (
    <Table aria-label="Posições ativas">
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Ticker</TableHead>
          <TableHead scope="col" className="text-right">
            Lote
          </TableHead>
          <TableHead scope="col">Data da compra</TableHead>
          {NUMBER_HEADERS.map((header) => (
            <TableHead key={header} scope="col" className="text-right">
              {header}
            </TableHead>
          ))}
          <TableHead scope="col">Venda prevista</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {positions.map((position) => (
          <TableRow key={position.id}>
            <TableCell className="font-semibold">{position.ticker}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatInteger(position.trancheNumber)}
            </TableCell>
            <TableCell className="tabular-nums">{formatDate(position.purchaseDate)}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatInteger(position.quantity)}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatMoney(position.averagePrice)}
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatMoney(position.costs)}</TableCell>
            <TableCell className="tabular-nums">{formatDate(position.plannedSaleDate)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
