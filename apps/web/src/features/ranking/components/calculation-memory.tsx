import type { ReactNode } from 'react';

import type {
  CalculationStepDto,
  MarketCapPriceDto,
  MemoryAccountDto,
  RankedCompanyDto,
  SourceDocumentDto,
} from '@mf/contracts';

import { CompanyMarkers } from './company-markers';
import { WhyButton, type WhyTopic } from './why-button';

import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  formatDate,
  formatInteger,
  formatMoney,
  formatPercent,
  formatQuantity,
} from '@/lib/format';

const NO_VALUE = '—';

type StepView = {
  readonly label: string;
  readonly format: (value: string) => string;
  readonly why?: WhyTopic;
};

/** DET-03 e DET-10: dinheiro e percentuais com 2 casas, sem outro arredondamento. */
const STEP_VIEWS: Readonly<Record<CalculationStepDto['name'], StepView>> = {
  ebitTtm: { label: 'EBIT LTM', format: formatMoney },
  netWorkingCapital: { label: 'Capital de giro líquido (CGL)', format: formatMoney },
  tangibleCapital: { label: 'Capital tangível', format: formatMoney },
  returnOnCapital: { label: 'ROC', format: formatPercent, why: 'returnOnCapital' },
  marketCap: { label: 'Valor de mercado', format: formatMoney },
  netDebt: { label: 'Dívida líquida', format: formatMoney },
  enterpriseValue: { label: 'Valor da empresa (EV)', format: formatMoney },
  earningsYield: { label: 'EY', format: formatPercent, why: 'earningsYield' },
};

const ACCOUNT_USES: Readonly<Record<MemoryAccountDto['usedFor'], string>> = {
  ebitYtd: 'EBIT acumulado no ano',
  ebitAnnual: 'EBIT do último exercício',
  ebitPreviousYtd: 'EBIT acumulado no mesmo período do ano anterior',
  currentAssets: 'Ativo circulante',
  cash: 'Caixa',
  financialInvestments: 'Aplicações financeiras',
  currentLiabilities: 'Passivo circulante',
  currentLoans: 'Empréstimos de curto prazo',
  nonCurrentLoans: 'Empréstimos de longo prazo',
  fixedAssets: 'Imobilizado',
  equity: 'Patrimônio líquido',
  minorityInterest: 'Participação de minoritários',
  leaseLiabilities: 'Arrendamentos',
};

const DOCUMENT_TYPES: Readonly<Record<SourceDocumentDto['type'], string>> = {
  QUARTERLY: 'ITR',
  ANNUAL: 'DFP',
};

function documentText(document: SourceDocumentDto): string {
  const type = DOCUMENT_TYPES[document.type];
  return `${type} de ${formatDate(document.referenceDate)}, versão ${String(document.version)}`;
}

type ValueRowProps = {
  readonly label: string;
  readonly value: string;
  readonly why?: WhyTopic | undefined;
  readonly children?: ReactNode;
};

function ValueRow({ label, value, why, children }: ValueRowProps) {
  return (
    <div className="flex flex-col gap-1 border-b border-border py-3 last:border-b-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <dt className="inline-flex items-center gap-1 text-body-sm font-semibold">
          <span>{label}</span>
          {why !== undefined && <WhyButton topic={why} />}
        </dt>
        <dd className="text-body-md tabular-nums">{value}</dd>
      </div>
      {children}
    </div>
  );
}

function Section({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <Card>
      <CardContent className="flex min-w-0 flex-col gap-3">
        <h2 className="text-title-md">{title}</h2>
        {children}
      </CardContent>
    </Card>
  );
}

function StepsSection({ steps }: { readonly steps: readonly CalculationStepDto[] }) {
  return (
    <Section title="Passos do cálculo">
      <dl>
        {steps.map((step) => {
          const view = STEP_VIEWS[step.name];
          return (
            <ValueRow
              key={step.name}
              label={view.label}
              value={view.format(step.value)}
              why={view.why}
            >
              <p className="text-caption text-muted-foreground">{step.formula}</p>
            </ValueRow>
          );
        })}
      </dl>
    </Section>
  );
}

function PositionsSection({ company }: { readonly company: RankedCompanyDto }) {
  const { positions } = company.memory;
  return (
    <Section title="Posições">
      <dl>
        <ValueRow label="Posição no ROC" value={formatInteger(positions.rocPosition)} />
        <ValueRow label="Posição no EY" value={formatInteger(positions.eyPosition)} />
        <ValueRow
          label="Pontuação"
          value={formatInteger(positions.combinedRank)}
          why="combinedRank"
        />
        <ValueRow
          label="Posição final"
          value={formatInteger(positions.finalPosition)}
          why="finalPosition"
        />
        <ValueRow label="Decil" value={formatInteger(positions.decile)} />
        <ValueRow label="Top 30" value={company.isTopRanked ? 'Sim' : 'Não'} why="topRanked" />
      </dl>
    </Section>
  );
}

function NumberHead({ children }: { readonly children: ReactNode }) {
  return (
    <TableHead scope="col" className="text-right">
      {children}
    </TableHead>
  );
}

function AccountRow({ account }: { readonly account: MemoryAccountDto }) {
  return (
    <TableRow>
      <TableCell className="tabular-nums">{account.accountCode}</TableCell>
      <TableCell className="whitespace-normal">{account.description}</TableCell>
      <TableCell className="whitespace-normal">{ACCOUNT_USES[account.usedFor]}</TableCell>
      <TableCell className="text-right tabular-nums">{formatMoney(account.value)}</TableCell>
      <TableCell>{documentText(account.document)}</TableCell>
      <TableCell className="tabular-nums">{formatDate(account.document.receivedAt)}</TableCell>
      <TableCell>
        {account.document.link === '' ? (
          NO_VALUE
        ) : (
          <a
            href={account.document.link}
            target="_blank"
            rel="noreferrer"
            className="text-primary underline-offset-4 hover:underline"
          >
            Ver na CVM
          </a>
        )}
      </TableCell>
    </TableRow>
  );
}

/** DET-01 e DET-07: cada conta com o documento entregue à CVM de onde veio. */
function AccountsSection({ accounts }: { readonly accounts: readonly MemoryAccountDto[] }) {
  const title = 'Contas da CVM';
  return (
    <Section title={title}>
      <Table aria-label={title}>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Conta</TableHead>
            <TableHead scope="col">Descrição</TableHead>
            <TableHead scope="col">Usada em</TableHead>
            <NumberHead>Valor</NumberHead>
            <TableHead scope="col">Documento</TableHead>
            <TableHead scope="col">Entregue em</TableHead>
            <TableHead scope="col">Fonte</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accounts.map((account) => (
            <AccountRow
              key={`${account.usedFor}-${account.accountCode}-${account.document.referenceDate}`}
              account={account}
            />
          ))}
        </TableBody>
      </Table>
    </Section>
  );
}

/** DET-02. */
function PricesSection({ prices }: { readonly prices: readonly MarketCapPriceDto[] }) {
  const title = 'Preços usados no valor de mercado';
  return (
    <Section title={title}>
      <Table aria-label={title}>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Ticker</TableHead>
            <TableHead scope="col">Classe</TableHead>
            <NumberHead>Preço</NumberHead>
            <TableHead scope="col">Pregão</TableHead>
            <NumberHead>Ações em circulação</NumberHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {prices.map((price) => (
            <TableRow key={price.ticker}>
              <TableCell className="font-semibold">{price.ticker}</TableCell>
              <TableCell>{price.shareClass}</TableCell>
              <TableCell className="text-right tabular-nums">{formatMoney(price.price)}</TableCell>
              <TableCell className="tabular-nums">
                {price.tradeDate === null ? NO_VALUE : formatDate(price.tradeDate)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatQuantity(price.outstandingShares)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Section>
  );
}

type Props = { readonly company: RankedCompanyDto };

/** RF-IND-05: a memória gravada no snapshot, com as marcações no topo (DET-09). */
export function CalculationMemory({ company }: Props) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      {company.markers.length > 0 && <CompanyMarkers markers={company.markers} />}
      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <StepsSection steps={company.memory.steps} />
        <PositionsSection company={company} />
      </div>
      <AccountsSection accounts={company.memory.accounts} />
      <PricesSection prices={company.memory.prices} />
    </div>
  );
}
