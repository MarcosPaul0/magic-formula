import { TriangleAlertIcon } from 'lucide-react';

import type { TrancheDto } from '@mf/contracts';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatDate } from '@/lib/format';

function Warning({ text }: { readonly text: string }) {
  return (
    <Alert role="status">
      <TriangleAlertIcon aria-hidden="true" className="text-warning" />
      <AlertDescription>{text}</AlertDescription>
    </Alert>
  );
}

/** REC-09: as ações da recomendação original, sem as substitutas acrescentadas depois. */
function recommendedCount(tranche: TrancheDto): number {
  const items = tranche.recommendation?.items ?? [];
  return items.filter((item) => item.substituteFor === null).length;
}

type Props = { readonly tranche: TrancheDto };

/** REC-12 (livro p. 104) e REC-09. */
export function TrancheWarnings({ tranche }: Props) {
  const count = recommendedCount(tranche);
  const isShort = tranche.recommendation !== null && count < tranche.size;
  return (
    <>
      {tranche.isBeforeScheduledDate && (
        <Warning
          text={`O lote ${String(tranche.number)} está previsto para ${formatDate(tranche.scheduledDate)} (livro p. 104)`}
        />
      )}
      {isShort && (
        <Warning
          text={`Só ${String(count)} empresas aptas no ranking; o lote fica com ${String(count)} ações`}
        />
      )}
    </>
  );
}
