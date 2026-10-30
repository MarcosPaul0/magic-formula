import type { ImportRunResponse, ImportRunSourceDto } from '@mf/contracts';

import { SOURCE_RESULT_LABELS } from '../lib/labels';
import { splitSourceMessage } from '../lib/source-message';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const RUN_TITLES: Readonly<Record<ImportRunResponse['status'], string>> = {
  RUNNING: 'Importação em andamento',
  SUCCEEDED: 'Importação concluída',
  FAILED: 'Importação concluída com falhas',
};

function SourceMessage({ message }: { readonly message: string }) {
  const parts = splitSourceMessage(message);
  if (!parts.hasUploadLink) return <p className="text-body-sm wrap-anywhere">{parts.text}</p>;
  return (
    <p className="text-body-sm wrap-anywhere">
      {parts.before}
      {/* Âncora na própria página: um link de rota recarregaria a tela e perderia o andamento. */}
      <a href="#envio-manual" className="text-primary underline-offset-4 hover:underline">
        envio manual
      </a>
      {parts.after}
    </p>
  );
}

function SourceRow({ source }: { readonly source: ImportRunSourceDto }) {
  return (
    <li className="flex flex-col gap-1 border-b py-2 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-body-sm font-medium wrap-anywhere">{source.source}</span>
        <Badge variant={source.result === 'FAILED' ? 'destructive' : 'secondary'}>
          {SOURCE_RESULT_LABELS[source.result]}
        </Badge>
      </div>
      {source.message && <SourceMessage message={source.message} />}
    </li>
  );
}

type Props = { readonly run: ImportRunResponse; readonly className?: string };

/** REG-08, REG-09 e UPL-04: o andamento e o resultado por fonte ou por arquivo. */
export function ImportRunProgress({ run, className }: Props) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{RUN_TITLES[run.status]}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul aria-live="polite" aria-label="Andamento por fonte">
          {run.sources.map((source) => (
            <SourceRow key={source.id} source={source} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
