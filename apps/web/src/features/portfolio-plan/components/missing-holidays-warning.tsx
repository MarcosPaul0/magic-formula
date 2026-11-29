import { TriangleAlertIcon } from 'lucide-react';
import { Link } from 'react-router';

import { Alert, AlertDescription } from '@/components/ui/alert';

type Props = { readonly years: readonly number[] };

/** HOL-07: num ano sem feriado cadastrado, as datas dos lotes só pulam fins de semana. */
export function MissingHolidaysWarning({ years }: Props) {
  return years.map((year) => (
    <Alert key={year}>
      <TriangleAlertIcon aria-hidden="true" className="text-warning" />
      <AlertDescription className="flex flex-wrap gap-x-2">
        <span>{`Feriados de ${String(year)} não cadastrados: as datas pulam só fins de semana`}</span>
        <Link to="/configuracoes" className="text-primary underline-offset-4 hover:underline">
          Cadastrar feriados
        </Link>
      </AlertDescription>
    </Alert>
  ));
}
