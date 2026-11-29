import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useImportRun } from '../api/queries';
import { dataImportKeys } from '../api/query-keys';

/** Acompanha a execução e, quando ela termina, atualiza a situação e o histórico (REG-08). */
export function useTrackedImportRun(runId: string | undefined) {
  const queryClient = useQueryClient();
  const run = useImportRun(runId);
  const status = run.data?.status;

  useEffect(() => {
    if (status === undefined || status === 'RUNNING') return;
    void queryClient.invalidateQueries({ queryKey: dataImportKeys.status() });
    void queryClient.invalidateQueries({ queryKey: dataImportKeys.histories() });
  }, [queryClient, runId, status]);

  return { run: run.data, isRunning: runId !== undefined && isInProgress(status, run.isError) };
}

function isInProgress(status: string | undefined, hasFailedToLoad: boolean): boolean {
  if (status === undefined) return !hasFailedToLoad;
  return status === 'RUNNING';
}
