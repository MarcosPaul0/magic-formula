import { ArrowLeftIcon } from 'lucide-react';
import { Link, useParams } from 'react-router';

/** RF-CAR-03: `/carteira/lotes/:n`. */
export function TranchePage() {
  const { n = '' } = useParams();
  return (
    <section data-testid="tranche-page" className="flex min-w-0 flex-col gap-6 p-4 md:p-8">
      <Link
        to="/carteira"
        className="flex items-center gap-2 text-body-sm text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Voltar para a carteira
      </Link>
      <h1 className="text-title-lg font-normal">{`Lote ${n}`}</h1>
    </section>
  );
}
