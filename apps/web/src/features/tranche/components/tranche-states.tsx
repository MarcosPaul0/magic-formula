import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

/** WEB-05. */
export function TrancheSkeleton() {
  return (
    <div role="status" aria-label="Carregando o lote" className="flex flex-col gap-3">
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

type ErrorProps = { readonly detail: string; readonly onRetry: () => void };

/** WEB-05: o `detail` também vai para o toast. */
export function TrancheError({ detail, onRetry }: ErrorProps) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert role="alert">
        <AlertTitle>Não foi possível carregar o lote</AlertTitle>
        <AlertDescription>{detail}</AlertDescription>
      </Alert>
      <Button variant="secondary" onClick={onRetry}>
        Tentar novamente
      </Button>
    </div>
  );
}
