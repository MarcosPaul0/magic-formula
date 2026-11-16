import type { PortfolioPlanDto, TaxRegimeDto } from '@mf/contracts';

import { formatDate, formatDateOfInstant, formatInteger, formatMoney } from '@/lib/format';

const TAX_REGIME_LABEL: Readonly<Record<TaxRegimeDto, string>> = {
  BR: 'Brasil',
  US_DIDACTIC: 'EUA didático',
};

function yesOrNo(value: boolean): string {
  return value ? 'Sim' : 'Não';
}

function SummaryItem({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-body-md tabular-nums">{value}</dd>
    </div>
  );
}

type Props = { readonly plan: PortfolioPlanDto };

/** RF-CAR-01: os parâmetros do plano, o aceite do termo (PLN-10) e os desvios (DEV-06). */
export function PlanSummary({ plan }: Props) {
  const { settings } = plan;
  return (
    <section aria-labelledby="plan-summary-title" className="flex flex-col gap-4">
      <h2 id="plan-summary-title" className="text-title-md">
        Plano
      </h2>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryItem label="Capital total" value={formatMoney(settings.totalCapital)} />
        <SummaryItem label="Número de ações" value={formatInteger(settings.targetPortfolioSize)} />
        <SummaryItem
          label="Intervalo entre lotes"
          value={`${String(settings.trancheIntervalMonths)} meses`}
        />
        <SummaryItem label="Data de início" value={formatDate(settings.startDate)} />
        <SummaryItem label="Regime fiscal" value={TAX_REGIME_LABEL[settings.taxRegime]} />
        <SummaryItem
          label="Aporte adicional por reposição"
          value={formatMoney(settings.additionalContributionPerReplacement)}
        />
        <SummaryItem
          label="Manter se ainda no topo"
          value={yesOrNo(settings.keepIfStillTopRanked)}
        />
        <SummaryItem label="Permite fracionário" value={yesOrNo(settings.allowFractionalShares)} />
      </dl>
      <p className="text-body-sm text-muted-foreground">
        {`Termo de ciência aceito em ${formatDateOfInstant(plan.acknowledgedAt)}`}
      </p>
      <p className="text-body-md">{`Desvios do plano: ${formatInteger(plan.deviationCount)}`}</p>
    </section>
  );
}
