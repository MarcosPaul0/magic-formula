import type { B3HolidayDto } from '@mf/contracts';

import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate } from '@/lib/format';

type Props = {
  readonly year: number;
  readonly holidays: readonly B3HolidayDto[];
  readonly isRemoving: boolean;
  readonly onRemove: (date: string) => void;
};

/** HOL-02 e HOL-03: os feriados do ano, em ordem de data, cada um removível. */
export function B3HolidaysTable({ year, holidays, isRemoving, onRemove }: Props) {
  if (holidays.length === 0) {
    return <p className="text-body-md">{`Nenhum feriado cadastrado em ${String(year)}.`}</p>;
  }
  const sorted = [...holidays].sort((left, right) => left.date.localeCompare(right.date));
  return (
    <Table aria-label={`Feriados B3 de ${String(year)}`}>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Data</TableHead>
          <TableHead scope="col">Descrição</TableHead>
          <TableHead scope="col">Ações</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((holiday) => (
          <TableRow key={holiday.date}>
            <TableCell className="tabular-nums">{formatDate(holiday.date)}</TableCell>
            <TableCell>{holiday.description}</TableCell>
            <TableCell>
              <Button
                size="sm"
                variant="secondary"
                aria-label={`Remover feriado de ${formatDate(holiday.date)}`}
                disabled={isRemoving}
                onClick={() => {
                  onRemove(holiday.date);
                }}
              >
                Remover
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
