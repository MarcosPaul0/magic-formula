import { useState } from 'react';

import { useStartUpdate } from '../api/mutations';
import { useTrackedImportRun } from '../hooks/use-tracked-import-run';
import { ImportRunProgress } from './import-run-progress';

import { Button } from '@/components/ui/button';

/** REG-08 e REG-09. */
export function UpdateDataButton() {
  const [runId, setRunId] = useState<string>();
  const startUpdate = useStartUpdate();
  const { run, isRunning } = useTrackedImportRun(runId);

  return (
    <>
      <Button
        size="lg"
        className="h-11 rounded-full px-5 text-base font-semibold"
        disabled={startUpdate.isPending || isRunning}
        onClick={() => {
          startUpdate.mutate(undefined, {
            onSuccess: (started) => {
              setRunId(started.runId);
            },
          });
        }}
      >
        Atualizar dados
      </Button>
      {run && <ImportRunProgress run={run} className="basis-full" />}
    </>
  );
}
