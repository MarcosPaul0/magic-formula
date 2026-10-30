import { useMutation } from '@tanstack/react-query';

import { ImportRunStartedResponseSchema, UploadPreviewResponseSchema } from '@mf/contracts';

import { DATA_IMPORTS_URL } from './queries';

import { apiRequest, apiSend } from '@/lib/api-client';

/** DL-01; o 409 de DL-02 vira toast com o `detail`. */
export function useStartUpdate() {
  return useMutation({
    mutationFn: () =>
      apiRequest(`${DATA_IMPORTS_URL}/updates`, ImportRunStartedResponseSchema, { method: 'POST' }),
  });
}

/** UPL-03: a recusa aparece na linha do arquivo, com a mensagem da API. */
export function useUploadFile() {
  return useMutation({
    meta: { isErrorShownOnScreen: true },
    mutationFn: (file: File) => {
      const body = new FormData();
      body.append('file', file);
      return apiRequest(`${DATA_IMPORTS_URL}/uploads`, UploadPreviewResponseSchema, {
        method: 'POST',
        body,
      });
    },
  });
}

/** UPL-05. */
export function useDiscardUpload() {
  return useMutation({
    mutationFn: (previewId: string) =>
      apiSend(`${DATA_IMPORTS_URL}/uploads/${previewId}`, { method: 'DELETE' }),
  });
}

/** UPL-04; o 404 de UPL-13 vira toast com o `detail`. */
export function useConfirmUploads() {
  return useMutation({
    mutationFn: (previewIds: readonly string[]) =>
      apiRequest(`${DATA_IMPORTS_URL}/uploads/confirmations`, ImportRunStartedResponseSchema, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ previewIds }),
      }),
  });
}
