import type { ReactNode } from 'react';
import { Link } from 'react-router';

import type {
  RecommendationItemDto,
  RecommendationItemStatusDto,
  TrancheRecommendationDto,
} from '@mf/contracts';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, formatInteger, formatMoney } from '@/lib/format';

const STATUS_LABEL: Readonly<Record<RecommendationItemStatusDto, string>> = {
  OPEN: 'Aberta',
  CONFIRMED: 'Comprada',
  NOT_BOUGHT: 'Não comprei',
};

/** REC-14. */
const ZERO_QUANTITY_WARNING = 'Capital por ação menor que o preço do lote padrão';

function SummaryItem({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-body-md tabular-nums">{value}</dd>
    </div>
  );
}

function ItemRow({
  item,
  actions,
}: {
  readonly item: RecommendationItemDto;
  readonly actions: ReactNode;
}) {
  return (
    <TableRow>
      <TableCell className="font-semibold">
        {item.ticker}
        {item.substituteFor !== null && (
          <span className="block text-caption font-normal text-muted-foreground">
            {`Substitui ${item.substituteFor}`}
          </span>
        )}
      </TableCell>
      <TableCell className="text-right tabular-nums">{formatInteger(item.finalPosition)}</TableCell>
      <TableCell className="text-right tabular-nums">{formatMoney(item.referencePrice)}</TableCell>
      <TableCell className="tabular-nums">{formatDate(item.priceDate)}</TableCell>
      <TableCell className="text-right tabular-nums">
        {formatInteger(item.suggestedQuantity)}
        {item.suggestedQuantity === 0 && (
          <span className="block max-w-48 text-caption whitespace-normal text-muted-foreground">
            {ZERO_QUANTITY_WARNING}
          </span>
        )}
      </TableCell>
      <TableCell className="text-right tabular-nums">{formatMoney(item.suggestedValue)}</TableCell>
      <TableCell>{STATUS_LABEL[item.status]}</TableCell>
      {actions !== undefined && <TableCell>{actions}</TableCell>}
    </TableRow>
  );
}

type Props = {
  readonly recommendation: TrancheRecommendationDto;
  readonly capital: string;
  /** Os botões de cada linha (confirmar, "Não comprei"), quando a tela os oferece. */
  readonly renderActions?: (item: RecommendationItemDto) => ReactNode;
};

/** REC-06 e REC-08: as ações do lote, vinculadas ao snapshot do ranking que as escolheu. */
export function RecommendationTable({ recommendation, capital, renderActions }: Props) {
  const snapshotHref = `/ranking?snapshot=${encodeURIComponent(recommendation.snapshotId)}`;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="flex flex-wrap items-center gap-x-3 text-body-sm">
        <span className="tabular-nums">{`Ranking de ${formatDate(recommendation.rankingAsOf)}`}</span>
        <Link to={snapshotHref} className="text-primary underline-offset-4 hover:underline">
          Ver ranking
        </Link>
      </p>
      <Table aria-label="Recomendação do lote">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Ticker</TableHead>
            <TableHead scope="col" className="text-right">
              Posição no ranking
            </TableHead>
            <TableHead scope="col" className="text-right">
              Preço de referência
            </TableHead>
            <TableHead scope="col">Data do pregão</TableHead>
            <TableHead scope="col" className="text-right">
              Quantidade
            </TableHead>
            <TableHead scope="col" className="text-right">
              Valor
            </TableHead>
            <TableHead scope="col">Situação</TableHead>
            {renderActions && <TableHead scope="col">Ações</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {recommendation.items.map((item) => (
            <ItemRow
              key={item.ticker}
              item={item}
              actions={renderActions ? <>{renderActions(item)}</> : undefined}
            />
          ))}
        </TableBody>
      </Table>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryItem label="Capital do lote" value={formatMoney(capital)} />
        <SummaryItem label="Total" value={formatMoney(recommendation.total)} />
        <SummaryItem label="Sobra de caixa" value={formatMoney(recommendation.leftover)} />
      </dl>
    </div>
  );
}
