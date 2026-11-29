import { useState } from 'react';

import { useDataImportHistory, useDataStatus } from '../api/queries';
import {
  DataStatusCard,
  DataStatusEmpty,
  DataStatusError,
  DataStatusSkeleton,
} from '../components/data-status-card';
import { ImportHistoryTable } from '../components/import-history-table';
import { ImportInstructions } from '../components/import-instructions';
import { UpdateDataButton } from '../components/update-data-button';
import { UploadZone } from '../components/upload-zone';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

function DataStatusSection() {
  const status = useDataStatus();
  if (status.isPending) return <DataStatusSkeleton />;
  if (status.isError) {
    return (
      <DataStatusError
        onRetry={() => {
          void status.refetch();
        }}
      />
    );
  }
  if (status.data.isEmpty) return <DataStatusEmpty />;
  return <DataStatusCard status={status.data} />;
}

function ImportHistoryContent() {
  const [page, setPage] = useState(1);
  const history = useDataImportHistory(page);
  if (history.isPending) {
    return (
      <div role="status" aria-label="Carregando o histórico" className="flex flex-col gap-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  if (history.isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-body-md">
          Não foi possível carregar o histórico.
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            void history.refetch();
          }}
        >
          Tentar novamente
        </Button>
      </div>
    );
  }
  if (history.data.totalItems === 0) {
    return <p className="text-body-md">Nenhuma importação registrada até agora.</p>;
  }
  return <ImportHistoryTable history={history.data} onPageChange={setPage} />;
}

function ImportHistorySection() {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <h2 className="text-title-md">Histórico de importações</h2>
      <ImportHistoryContent />
    </section>
  );
}

/** RF-ING-09: `/dados`. Cada parte da tela cuida dos próprios estados. */
export function DataPage() {
  return (
    <section data-testid="data-page" className="flex min-w-0 flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title-lg font-normal">Dados</h1>
        <UpdateDataButton />
      </div>
      <DataStatusSection />
      <section id="envio-manual" className="flex scroll-mt-4 flex-col gap-4">
        <h2 className="text-title-md">Envio manual</h2>
        <ImportInstructions />
        <UploadZone />
      </section>
      <ImportHistorySection />
    </section>
  );
}
