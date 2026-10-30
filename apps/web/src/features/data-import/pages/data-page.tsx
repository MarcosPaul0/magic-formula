import { useDataStatus } from '../api/queries';
import {
  DataStatusCard,
  DataStatusEmpty,
  DataStatusError,
  DataStatusSkeleton,
} from '../components/data-status-card';
import { ImportInstructions } from '../components/import-instructions';
import { UpdateDataButton } from '../components/update-data-button';
import { UploadZone } from '../components/upload-zone';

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
    </section>
  );
}
