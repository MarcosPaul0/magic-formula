import type { UniverseResponse } from '@mf/contracts';

import { Card, CardContent } from '@/components/ui/card';
import { formatDate, formatInteger } from '@/lib/format';

type RowProps = { readonly label: string; readonly value: string };

function SummaryRow({ label, value }: RowProps) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-title-md tabular-nums">{value}</dd>
    </div>
  );
}

type Props = { readonly universe: UniverseResponse };

/** WEB-01. */
export function UniverseSummary({ universe }: Props) {
  return (
    <Card>
      <CardContent>
        <dl className="grid gap-4 sm:grid-cols-3">
          <SummaryRow label="Data-base" value={formatDate(universe.asOf)} />
          <SummaryRow label="Elegíveis" value={formatInteger(universe.totals.eligible)} />
          <SummaryRow label="Excluídas" value={formatInteger(universe.totals.excluded)} />
        </dl>
      </CardContent>
    </Card>
  );
}
