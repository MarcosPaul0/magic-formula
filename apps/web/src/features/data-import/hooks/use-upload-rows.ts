import { useRef, useState } from 'react';

import type { UploadPreviewResponse } from '@mf/contracts';

import { useDiscardUpload, useUploadFile } from '../api/mutations';

import { ApiError } from '@/lib/api-client';

type UploadOutcome =
  | { readonly state: 'valid'; readonly preview: UploadPreviewResponse }
  | { readonly state: 'rejected'; readonly message: string };

export type UploadRow = { readonly id: number; readonly fileName: string } & (
  { readonly state: 'sending' } | UploadOutcome
);

/** UPL-02 e UPL-05: uma linha por arquivo, na ordem em que foram enviados. */
export function useUploadRows() {
  const [rows, setRows] = useState<readonly UploadRow[]>([]);
  const nextRowId = useRef(0);
  const uploadFile = useUploadFile();
  const discardUpload = useDiscardUpload();

  const settleRow = (id: number, outcome: UploadOutcome) => {
    setRows((current) =>
      current.map((row) =>
        row.id === id ? { id: row.id, fileName: row.fileName, ...outcome } : row,
      ),
    );
  };

  const removeRow = (id: number) => {
    setRows((current) => current.filter((row) => row.id !== id));
  };

  /** Um por vez: a prévia lê o arquivo inteiro, e um ZIP anual leva cerca de 1 minuto. */
  const send = async (files: readonly File[]): Promise<void> => {
    const added = files.map((file) => {
      nextRowId.current += 1;
      return { id: nextRowId.current, fileName: file.name, state: 'sending' as const, file };
    });
    setRows((current) => [
      ...current,
      ...added.map(({ id, fileName, state }) => ({ id, fileName, state })),
    ]);
    for (const { id, file } of added) {
      try {
        const preview = await uploadFile.mutateAsync(file);
        settleRow(id, { state: 'valid', preview });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        settleRow(id, { state: 'rejected', message });
      }
    }
  };

  const remove = (row: UploadRow): void => {
    if (row.state !== 'valid') {
      removeRow(row.id);
      return;
    }
    discardUpload.mutate(row.preview.previewId, {
      onSuccess: () => {
        removeRow(row.id);
      },
      onError: (error) => {
        // A prévia já expirou (UPL-12): não há mais o que apagar.
        if (error instanceof ApiError && error.status === 404) removeRow(row.id);
      },
    });
  };

  const removeConfirmed = (): void => {
    setRows((current) => current.filter((row) => row.state !== 'valid'));
  };

  return { rows, send, remove, removeConfirmed };
}
