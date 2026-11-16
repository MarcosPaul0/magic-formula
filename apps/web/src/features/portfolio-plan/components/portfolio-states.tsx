import { Link } from 'react-router';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/** WEB-05. */
export function PortfolioSkeleton() {
  return (
    <div role="status" aria-label="Carregando a carteira" className="flex flex-col gap-3">
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

/** PLN-14. */
export function PortfolioEmpty() {
  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-3">
        <h2 className="text-title-md">Nenhum plano criado</h2>
        <p className="text-body-md">
          Crie o plano com seu capital e o número de ações para receber os lotes de compra.
        </p>
        <Button asChild>
          <Link to="/carteira/novo-plano">Criar plano</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

type ErrorProps = { readonly detail: string; readonly onRetry: () => void };

/** WEB-05: o `detail` também vai para o toast. */
export function PortfolioError({ detail, onRetry }: ErrorProps) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert role="alert">
        <AlertTitle>Não foi possível carregar a carteira</AlertTitle>
        <AlertDescription>{detail}</AlertDescription>
      </Alert>
      <Button variant="secondary" onClick={onRetry}>
        Tentar novamente
      </Button>
    </div>
  );
}
