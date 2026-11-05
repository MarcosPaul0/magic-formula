import { useId } from 'react';

import type {
  ExcludableSectorDto,
  RankingExportFormatDto,
  RankingSnapshotDto,
  ScreeningParameterNameDto,
  ScreeningParameterValues,
} from '@mf/contracts';

import { rankingExportUrl } from '../api/queries';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatDate, formatInteger, formatMoney } from '@/lib/format';

const SECTOR_LABELS: Readonly<Record<ExcludableSectorDto, string>> = {
  FINANCIAL: 'Financeiro',
  UTILITIES: 'Utilidade Pública',
};

function onOff(isOn: boolean): string {
  return isOn ? 'Ligado' : 'Desligado';
}

function sectorsText(sectors: readonly ExcludableSectorDto[]): string {
  if (sectors.length === 0) return 'Nenhum';
  return sectors.map((sector) => SECTOR_LABELS[sector]).join(' e ');
}

/** Os valores no mesmo texto de `/configuracoes`. */
function parameterText(name: ScreeningParameterNameDto, values: ScreeningParameterValues): string {
  switch (name) {
    case 'minDailyLiquidity':
      return `${formatMoney(values.minDailyLiquidity)}/dia`;
    case 'minMarketCap':
      return formatMoney(values.minMarketCap);
    case 'liquidityWindowSessions':
    case 'maxSessionsWithoutTrade':
      return `${formatInteger(values[name])} pregões`;
    case 'maxStatementAgeDays':
    case 'recentResultsDays':
      return `${formatInteger(values[name])} dias`;
    case 'blockRecentResults':
    case 'floorNegativeWorkingCapital':
    case 'includeLeasesInDebt':
    case 'includeMinorityInterestInEv':
    case 'excludeJudicialRecovery':
      return onOff(values[name]);
    case 'excludedSectors':
      return sectorsText(values.excludedSectors);
  }
}

type RowProps = { readonly label: string; readonly value: string };

function SummaryRow({ label, value }: RowProps) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-title-md tabular-nums">{value}</dd>
    </div>
  );
}

function ParameterRow({ label, value }: RowProps) {
  return (
    <div className="flex flex-col">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-body-sm tabular-nums">{value}</dd>
    </div>
  );
}

const EXPORTS: readonly (readonly [RankingExportFormatDto, string])[] = [
  ['csv', 'Exportar CSV'],
  ['xlsx', 'Exportar XLSX'],
];

/** EXP-01 e EXP-02: links de download do snapshot que está na tela. */
function ExportLinks({ snapshotId }: { readonly snapshotId: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {EXPORTS.map(([format, label]) => (
        <Button key={format} variant="secondary" asChild>
          <a href={rankingExportUrl(snapshotId, format)} download>
            {label}
          </a>
        </Button>
      ))}
    </div>
  );
}

type Props = { readonly snapshot: RankingSnapshotDto };

/** WEB-06: de onde veio o ranking na tela. */
export function RankingHeader({ snapshot }: Props) {
  const parametersTitleId = useId();
  const { values, parameters } = snapshot.parameters;
  return (
    <Card>
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <dl className="grid flex-1 gap-4 sm:grid-cols-3">
            <SummaryRow label="Data-base" value={formatDate(snapshot.asOf)} />
            <SummaryRow label="Versão do algoritmo" value={snapshot.algorithmVersion} />
            <SummaryRow label="Tamanho do universo" value={formatInteger(snapshot.universeSize)} />
          </dl>
          <ExportLinks snapshotId={snapshot.id} />
        </div>
        <section aria-labelledby={parametersTitleId} className="flex flex-col gap-3">
          <h2 id={parametersTitleId} className="text-title-sm">
            Parâmetros usados
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {parameters.map((parameter) => (
              <ParameterRow
                key={parameter.name}
                label={parameter.label}
                value={parameterText(parameter.name, values)}
              />
            ))}
          </dl>
        </section>
      </CardContent>
    </Card>
  );
}
