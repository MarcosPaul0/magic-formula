import { TriangleAlertIcon } from 'lucide-react';

import type { EligibleCompanyDto, UniverseMarkerDto } from '@mf/contracts';

import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatMoney, formatPercent } from '@/lib/format';

const NO_VALUE = '—';

const BADGE_LABELS: Readonly<Record<Exclude<UniverseMarkerDto, 'resultado_recente'>, string>> = {
  preco_estimado: 'Preço estimado',
  quantidade_acoes_inferida: 'Quantidade de ações inferida',
  quantidade_acoes_suspeita: 'Quantidade de ações suspeita',
  versao_vigente_sem_linhas: 'Balanço anterior usado',
  setor_indefinido: 'Setor indefinido',
};

function recentResultsMessage(days: number): string {
  const unit = days === 1 ? 'dia' : 'dias';
  return `Resultado divulgado há ${String(days)} ${unit}. O livro recomenda aguardar (p. 105)`;
}

/** WEB-05. */
function RecentResultsIcon({ days }: { readonly days: number }) {
  const message = recentResultsMessage(days);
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

function CompanyMarkers({ company }: { readonly company: EligibleCompanyDto }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {company.markers.map((marker) =>
        marker === 'resultado_recente' ? (
          <RecentResultsIcon key={marker} days={company.daysSinceResults} />
        ) : (
          <Badge key={marker} variant="secondary">
            {BADGE_LABELS[marker]}
          </Badge>
        ),
      )}
    </div>
  );
}

function NumberCell({ value }: { readonly value: string }) {
  return <TableCell className="text-right tabular-nums">{value}</TableCell>;
}

function CompanyRow({ company }: { readonly company: EligibleCompanyDto }) {
  return (
    <TableRow>
      <TableCell className="font-semibold">{company.ticker}</TableCell>
      <TableCell>{company.name}</TableCell>
      <TableCell>{company.sector ?? NO_VALUE}</TableCell>
      <NumberCell value={formatMoney(company.marketCap)} />
      <NumberCell value={formatMoney(company.liquidity)} />
      <NumberCell value={formatPercent(company.returnOnCapital)} />
      <NumberCell value={formatPercent(company.earningsYield)} />
      <TableCell>
        <CompanyMarkers company={company} />
      </TableCell>
    </TableRow>
  );
}

type Props = { readonly companies: readonly EligibleCompanyDto[] };

/** WEB-02: a ordem é a da API (alfabética por ticker), porque outra sugeriria recomendação. */
export function EligibleCompaniesTable({ companies }: Props) {
  if (companies.length === 0) {
    return <p className="text-body-md">Nenhuma empresa elegível nesta data-base.</p>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Ticker</TableHead>
          <TableHead scope="col">Nome</TableHead>
          <TableHead scope="col">Setor</TableHead>
          <TableHead scope="col" className="text-right">
            Valor de mercado
          </TableHead>
          <TableHead scope="col" className="text-right">
            Liquidez
          </TableHead>
          <TableHead scope="col" className="text-right">
            ROC
          </TableHead>
          <TableHead scope="col" className="text-right">
            EY
          </TableHead>
          <TableHead scope="col">Marcações</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {companies.map((company) => (
          <CompanyRow key={company.cnpj} company={company} />
        ))}
      </TableBody>
    </Table>
  );
}
