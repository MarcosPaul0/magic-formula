import { useState } from 'react';

import { useAddB3Holiday, useRemoveB3Holiday } from '../api/mutations';
import { useB3Holidays } from '../api/queries';
import { AddB3HolidayForm } from './add-b3-holiday-form';
import { B3HolidaysTable } from './b3-holidays-table';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

/** O ano anterior, o corrente e os três seguintes: os lotes da E4a chegam a 10 meses adiante. */
function yearOptions(currentYear: number): readonly number[] {
  return [-1, 0, 1, 2, 3].map((offset) => currentYear + offset);
}

function HolidayList({ year }: { readonly year: number }) {
  const holidays = useB3Holidays(year);
  const remove = useRemoveB3Holiday();
  if (holidays.isPending) {
    return (
      <div role="status" aria-label="Carregando os feriados" className="flex flex-col gap-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  if (holidays.isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Alert role="alert">
          <AlertTitle>Não foi possível carregar os feriados</AlertTitle>
          <AlertDescription>{holidays.error.message}</AlertDescription>
        </Alert>
        <Button
          variant="secondary"
          onClick={() => {
            void holidays.refetch();
          }}
        >
          Tentar novamente
        </Button>
      </div>
    );
  }
  return (
    <B3HolidaysTable
      year={year}
      holidays={holidays.data}
      isRemoving={remove.isPending}
      onRemove={(date) => {
        remove.mutate(date);
      }}
    />
  );
}

/** RF-CFG-02: "Feriados B3" em `/configuracoes`; as datas dos lotes pulam estes dias. */
export function B3HolidaysSection() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const add = useAddB3Holiday();
  return (
    <section aria-labelledby="b3-holidays-title" className="flex min-w-0 flex-col gap-4">
      <h2 id="b3-holidays-title" className="text-title-md">
        Feriados B3
      </h2>
      <div className="flex flex-col gap-2">
        <Label htmlFor="b3-holidays-year">Ano</Label>
        <Select
          value={String(year)}
          onValueChange={(value) => {
            setYear(Number(value));
          }}
        >
          <SelectTrigger id="b3-holidays-year" className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {yearOptions(currentYear).map((option) => (
              <SelectItem key={option} value={String(option)}>
                {String(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <HolidayList year={year} />
      <AddB3HolidayForm
        isAdding={add.isPending}
        onAdd={async (request) => {
          await add.mutateAsync(request);
          setYear(Number(request.date.slice(0, 4)));
        }}
      />
    </section>
  );
}
