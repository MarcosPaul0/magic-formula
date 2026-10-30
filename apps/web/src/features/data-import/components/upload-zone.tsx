import { type DragEvent, useId, useState } from 'react';

import { useConfirmUploads } from '../api/mutations';
import { useTrackedImportRun } from '../hooks/use-tracked-import-run';
import { useUploadRows } from '../hooks/use-upload-rows';
import { ImportRunProgress } from './import-run-progress';
import { UploadPreviewList } from './upload-preview-list';

import { Button } from '@/components/ui/button';

const ACCEPTED_FILES = '.zip,.csv,.xlsx';

/** UPL-02, UPL-04 e UPL-05: só os arquivos válidos da prévia vão para a importação. */
export function UploadZone() {
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const [runId, setRunId] = useState<string>();
  const { rows, send, remove, removeConfirmed } = useUploadRows();
  const confirmUploads = useConfirmUploads();
  const { run, isRunning } = useTrackedImportRun(runId);

  const validPreviewIds = rows.flatMap((row) =>
    row.state === 'valid' ? [row.preview.previewId] : [],
  );
  const isSending = rows.some((row) => row.state === 'sending');
  const canConfirm =
    validPreviewIds.length > 0 && !isSending && !isRunning && !confirmUploads.isPending;

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    void send([...event.dataTransfer.files]);
  };

  const onDragOver = (event: DragEvent) => {
    event.preventDefault();
    setIsDragging(true);
  };

  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-label="Área de envio de arquivos"
        data-dragging={isDragging}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={() => {
          setIsDragging(false);
        }}
        className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center data-[dragging=true]:border-primary data-[dragging=true]:bg-accent"
      >
        <p className="text-body-sm">Arraste os arquivos para cá ou selecione no seu computador.</p>
        <input
          id={inputId}
          type="file"
          multiple
          accept={ACCEPTED_FILES}
          className="peer sr-only"
          onChange={(event) => {
            void send([...(event.target.files ?? [])]);
            // Permite escolher de novo o mesmo arquivo depois de removê-lo.
            event.target.value = '';
          }}
        />
        <Button
          asChild
          variant="secondary"
          className="h-11 cursor-pointer rounded-full px-5 text-base font-semibold peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50"
        >
          <label htmlFor={inputId}>Selecionar arquivos</label>
        </Button>
      </div>
      {rows.length > 0 && <UploadPreviewList rows={rows} onRemove={remove} />}
      <div>
        <Button
          className="h-11 rounded-full px-5 text-base font-semibold"
          disabled={!canConfirm}
          onClick={() => {
            confirmUploads.mutate(validPreviewIds, {
              onSuccess: (started) => {
                setRunId(started.runId);
                removeConfirmed();
              },
            });
          }}
        >
          Confirmar importação
        </Button>
      </div>
      {run && <ImportRunProgress run={run} />}
    </div>
  );
}
