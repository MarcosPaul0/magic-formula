import type { TrancheDto, TrancheStatusDto } from '@mf/contracts';

import { formatDate, formatInteger, formatMoney } from '@/lib/format';

/** SCH-10. */
const STATUS_LABEL: Readonly<Record<TrancheStatusDto, string>> = {
  PENDING: 'Pendente',
  RECOMMENDED: 'Recomendado',
  PURCHASED: 'Comprado',
};

function SummaryItem({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-body-md tabular-nums">{value}</dd>
    </div>
  );
}

type Props = { readonly tranche: TrancheDto };

/** RF-CAR-02: data prevista, número de ações, capital e situação do lote. */
export function TrancheSummary({ tranche }: Props) {
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <SummaryItem label="Data prevista" value={formatDate(tranche.scheduledDate)} />
      <SummaryItem label="Ações" value={formatInteger(tranche.size)} />
      <SummaryItem label="Capital" value={formatMoney(tranche.capital)} />
      <SummaryItem label="Situação" value={STATUS_LABEL[tranche.status]} />
    </dl>
  );
}
