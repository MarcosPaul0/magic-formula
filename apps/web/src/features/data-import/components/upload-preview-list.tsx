import type { UploadRow } from '../hooks/use-upload-rows';
import { IMPORT_TYPE_LABELS } from '../lib/labels';
import { previewSummary } from '../lib/preview-summary';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

function RowDetails({ row }: { readonly row: UploadRow }) {
  if (row.state === 'sending') {
    return <p className="text-body-sm">Enviando e analisando o arquivo…</p>;
  }
  if (row.state === 'rejected') {
    return <p className="text-body-sm wrap-anywhere text-destructive">{row.message}</p>;
  }
  return (
    <div className="flex flex-col gap-1">
      <Badge variant="secondary">{IMPORT_TYPE_LABELS[row.preview.detectedType]}</Badge>
      <p className="text-body-sm">{previewSummary(row.preview).join(' · ')}</p>
    </div>
  );
}

type Props = {
  readonly rows: readonly UploadRow[];
  readonly onRemove: (row: UploadRow) => void;
};

/** UPL-02 e UPL-05: uma linha por arquivo, com o resumo ou o motivo da recusa. */
export function UploadPreviewList({ rows, onRemove }: Props) {
  return (
    <ul aria-label="Arquivos enviados" className="flex flex-col">
      {rows.map((row) => (
        <li key={row.id} className="flex flex-col gap-2 border-b py-3 last:border-b-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 text-body-sm font-medium wrap-anywhere">{row.fileName}</span>
            <Button
              variant="ghost"
              size="sm"
              disabled={row.state === 'sending'}
              aria-label={`Remover ${row.fileName}`}
              onClick={() => {
                onRemove(row);
              }}
            >
              Remover
            </Button>
          </div>
          <RowDetails row={row} />
        </li>
      ))}
    </ul>
  );
}
