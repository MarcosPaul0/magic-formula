import { Link } from 'react-router';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/** WEB-07. */
export function UniverseSkeleton() {
  return (
    <div role="status" aria-label="Carregando o universo" className="flex flex-col gap-3">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

/** WEB-06. */
export function UniverseNoQuotes() {
  return (
    <Card>
      <CardContent className="flex flex-col gap-2">
        <h2 className="text-title-md">Não há cotações importadas até esta data</h2>
        <p className="text-body-md">
          Importe as cotações da B3 em{' '}
          <Link to="/dados" className="text-primary underline-offset-4 hover:underline">
            Dados
          </Link>{' '}
          para ver o universo.
        </p>
      </CardContent>
    </Card>
  );
}

type ErrorProps = { readonly detail: string; readonly onRetry: () => void };

/** WEB-08. */
export function UniverseError({ detail, onRetry }: ErrorProps) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert role="alert">
        <AlertTitle>Não foi possível carregar o universo</AlertTitle>
        <AlertDescription>{detail}</AlertDescription>
      </Alert>
      <Button variant="secondary" onClick={onRetry}>
        Tentar novamente
      </Button>
    </div>
  );
}
