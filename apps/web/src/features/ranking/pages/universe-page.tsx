import { useId, useState } from 'react';

import type { UniverseResponse } from '@mf/contracts';

import { useUniverse } from '../api/queries';
import { EligibleCompaniesTable } from '../components/eligible-companies-table';
import { ExcludedCompaniesTable } from '../components/excluded-companies-table';
import { UniverseError, UniverseNoQuotes, UniverseSkeleton } from '../components/universe-states';
import { UniverseSummary } from '../components/universe-summary';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError } from '@/lib/api-client';

const NO_QUOTES_CODE = 'SCREENING_NO_QUOTES';

function hasNoQuotes(error: Error): boolean {
  return error instanceof ApiError && error.problem?.code === NO_QUOTES_CODE;
}

function UniverseContent({ universe }: { readonly universe: UniverseResponse }) {
  return (
    <>
      <UniverseSummary universe={universe} />
      <section className="flex min-w-0 flex-col gap-4">
        <h2 className="text-title-md">Empresas elegíveis</h2>
        <EligibleCompaniesTable companies={universe.eligible} />
      </section>
      <section className="flex min-w-0 flex-col gap-4">
        <h2 className="text-title-md">Empresas excluídas</h2>
        <ExcludedCompaniesTable companies={universe.excluded} reasons={universe.reasons} />
      </section>
    </>
  );
}

/** RF-UNI-04: `/universo`. O campo de data-base fica na tela em todos os estados. */
export function UniversePage() {
  const asOfFieldId = useId();
  const [selectedAsOf, setSelectedAsOf] = useState<string | undefined>(undefined);
  // Campo limpo ('') lê o último pregão, sem repor a data enquanto o usuário digita outra.
  const universe = useUniverse(selectedAsOf === '' ? undefined : selectedAsOf);

  function renderContent() {
    if (universe.isPending) return <UniverseSkeleton />;
    if (universe.isSuccess) return <UniverseContent universe={universe.data} />;
    if (hasNoQuotes(universe.error)) return <UniverseNoQuotes />;
    return (
      <UniverseError
        detail={universe.error.message}
        onRetry={() => {
          void universe.refetch();
        }}
      />
    );
  }

  return (
    <section data-testid="universe-page" className="flex min-w-0 flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-title-lg font-normal">Universo</h1>
        <div className="flex flex-col gap-2">
          <Label htmlFor={asOfFieldId}>Data-base</Label>
          <Input
            id={asOfFieldId}
            type="date"
            className="w-44 tabular-nums"
            value={selectedAsOf ?? universe.data?.asOf ?? ''}
            onChange={(event) => {
              setSelectedAsOf(event.target.value);
            }}
          />
        </div>
      </div>
      {renderContent()}
    </section>
  );
}
