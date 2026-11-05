import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/** WEB-16: no lugar do cabeçalho e da tabela. */
export function RankingSkeleton() {
  return (
    <div role="status" aria-label="Carregando o ranking" className="flex flex-col gap-3">
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

/** WEB-15: o botão "Calcular ranking" fica no formulário acima. */
export function RankingEmpty() {
  return (
    <Card>
      <CardContent className="flex flex-col gap-2">
        <h2 className="text-title-md">Nenhum ranking calculado ainda</h2>
        <p className="text-body-md">
          Use &quot;Calcular ranking&quot; para ordenar as empresas do universo pela Fórmula Mágica.
        </p>
      </CardContent>
    </Card>
  );
}

type ErrorProps = { readonly detail: string; readonly onRetry: () => void };

/** WEB-17. */
export function RankingError({ detail, onRetry }: ErrorProps) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert role="alert">
        <AlertTitle>Não foi possível carregar o ranking</AlertTitle>
        <AlertDescription>{detail}</AlertDescription>
      </Alert>
      <Button variant="secondary" onClick={onRetry}>
        Tentar novamente
      </Button>
    </div>
  );
}
