import { TriangleAlertIcon } from 'lucide-react';

import type { DataStatusResponse } from '@mf/contracts';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/format';

const NO_DATA = 'Sem dados';

type DateRowProps = { readonly label: string; readonly date: string | null };

function DateRow({ label, date }: DateRowProps) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-title-md tabular-nums">{date ? formatDate(date) : NO_DATA}</dd>
    </div>
  );
}

type StaleAlertProps = { readonly title: string; readonly description: string };

function StaleAlert({ title, description }: StaleAlertProps) {
  return (
    <Alert>
      <TriangleAlertIcon aria-hidden="true" className="text-warning" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
}

type Props = { readonly status: DataStatusResponse };

/** REG-02 a REG-04: as regras dos alertas rodam na API; aqui só o texto de cada booleano. */
export function DataStatusCard({ status }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Situação dos dados</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid gap-4 sm:grid-cols-3">
          <DateRow label="Último pregão" date={status.lastSession} />
          <DateRow label="Último ITR/DFP recebido" date={status.lastStatementReceivedAt} />
          <DateRow label="Última importação do cadastro" date={status.lastCadastreImportDate} />
        </dl>
        {status.isQuotesStale && (
          <StaleAlert
            title="Cotações desatualizadas"
            description='O último pregão na base tem mais de 5 dias úteis. Use "Atualizar dados".'
          />
        )}
        {status.isStatementsStale && (
          <StaleAlert
            title="Demonstrações desatualizadas"
            description='O prazo da CVM já passou e nenhum ITR ou DFP foi importado depois dele. Use "Atualizar dados".'
          />
        )}
      </CardContent>
    </Card>
  );
}

/** REG-06. */
export function DataStatusSkeleton() {
  return (
    <div
      role="status"
      aria-label="Carregando a situação dos dados"
      className="flex flex-col gap-3 rounded-lg border p-4"
    >
      <Skeleton className="h-6 w-48 max-w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
}

type ErrorProps = { readonly onRetry: () => void };

/** REG-07. */
export function DataStatusError({ onRetry }: ErrorProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-3">
        <p role="alert" className="text-body-md">
          Não foi possível carregar a situação dos dados.
        </p>
        <Button variant="secondary" onClick={onRetry}>
          Tentar novamente
        </Button>
      </CardContent>
    </Card>
  );
}

/** REG-05. */
export function DataStatusEmpty() {
  return (
    <Card>
      <CardContent className="flex flex-col gap-2">
        <h2 className="text-title-md">A base ainda não tem dados</h2>
        <p className="text-body-md">
          Use &quot;Atualizar dados&quot; para baixar das fontes oficiais, ou envie os arquivos em{' '}
          <a href="#envio-manual" className="text-primary underline-offset-4 hover:underline">
            envio manual
          </a>
          .
        </p>
      </CardContent>
    </Card>
  );
}
