import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

/** DEV-01, palavra por palavra (livro p. 109–110). */
const CHERRY_PICKING_WARNING =
  'O livro desaconselha escolher a dedo entre as ações da lista: a maioria parece desfavorecida no momento da compra, e é isso que cria a oportunidade (p. 109–110).';

/** DEV-01 e DEV-04: o alerta que acompanha todo desvio registrado. */
export function DeviationAlert() {
  return (
    <Alert role="alert">
      <AlertTitle>Desvio do plano registrado</AlertTitle>
      <AlertDescription>{CHERRY_PICKING_WARNING}</AlertDescription>
    </Alert>
  );
}
