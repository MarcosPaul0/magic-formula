import { TriangleAlertIcon } from 'lucide-react';

import type { RankingMarkerDto } from '@mf/contracts';

import { WhyButton } from './why-button';

import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type BadgeMarker = Exclude<RankingMarkerDto, 'resultado_recente' | 'ebit_negativo'>;

const BADGE_LABELS: Readonly<Record<BadgeMarker, string>> = {
  preco_estimado: 'Preço estimado',
  quantidade_acoes_inferida: 'Quantidade de ações inferida',
  quantidade_acoes_suspeita: 'Quantidade de ações suspeita',
  versao_vigente_sem_linhas: 'Balanço anterior usado',
  setor_indefinido: 'Setor indefinido',
};

const BOOK_ADVICE = 'O livro recomenda aguardar (p. 105)';

function recentResultsMessage(daysSinceResults: number | undefined): string {
  if (daysSinceResults === undefined) return `Resultado divulgado há poucos dias. ${BOOK_ADVICE}`;
  const unit = daysSinceResults === 1 ? 'dia' : 'dias';
  return `Resultado divulgado há ${String(daysSinceResults)} ${unit}. ${BOOK_ADVICE}`;
}

/** WEB-05 (E2 e E3). */
function RecentResultsIcon({
  daysSinceResults,
}: {
  readonly daysSinceResults?: number | undefined;
}) {
  const message = recentResultsMessage(daysSinceResults);
  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        aria-label={message}
        className="inline-flex size-6 items-center justify-center rounded-full"
      >
        <TriangleAlertIcon aria-hidden="true" className="size-4 text-warning" />
      </TooltipTrigger>
      <TooltipContent>{message}</TooltipContent>
    </Tooltip>
  );
}

/** WEB-04 (E3): a empresa fica no ranking, mas não pode ser comprada (03 §3, livro p. 51). */
function NegativeEbitBadge() {
  return (
    <span className="inline-flex items-center gap-1">
      <Badge variant="outline">Não elegível para compra</Badge>
      <WhyButton topic="negativeEbit" />
    </span>
  );
}

function Marker({
  marker,
  daysSinceResults,
}: { readonly marker: RankingMarkerDto } & Omit<Props, 'markers'>) {
  if (marker === 'resultado_recente')
    return <RecentResultsIcon daysSinceResults={daysSinceResults} />;
  if (marker === 'ebit_negativo') return <NegativeEbitBadge />;
  return <Badge variant="secondary">{BADGE_LABELS[marker]}</Badge>;
}

type Props = {
  readonly markers: readonly RankingMarkerDto[];
  /** O universo da E2 sabe os dias desde o resultado; o snapshot do ranking não guarda. */
  readonly daysSinceResults?: number | undefined;
};

/** As marcações do universo (E2) e do ranking (E3), com os mesmos selos nas duas telas. */
export function CompanyMarkers({ markers, daysSinceResults }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {markers.map((marker) => (
        <Marker key={marker} marker={marker} daysSinceResults={daysSinceResults} />
      ))}
    </div>
  );
}
