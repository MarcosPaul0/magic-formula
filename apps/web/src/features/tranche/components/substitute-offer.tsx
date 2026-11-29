import type { RecommendationItemDto } from '@mf/contracts';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatInteger, formatMoney } from '@/lib/format';

type Props = {
  readonly offer: RecommendationItemDto;
  readonly isAccepting: boolean;
  readonly onAccept: () => void;
};

/** DEV-02 e DEV-03: a próxima empresa do ranking do lote, no lugar da que não foi comprada. */
export function SubstituteOffer({ offer, isAccepting, onAccept }: Props) {
  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-3">
        <h3 className="text-title-sm">{`Substituta de ${offer.substituteFor ?? ''}`}</h3>
        <p className="text-body-md tabular-nums">
          <span className="font-semibold">{offer.ticker}</span>
          {` · posição ${formatInteger(offer.finalPosition)} no ranking · ${formatInteger(offer.suggestedQuantity)} ações · ${formatMoney(offer.suggestedValue)}`}
        </p>
        <Button disabled={isAccepting} onClick={onAccept}>
          Usar substituta
        </Button>
      </CardContent>
    </Card>
  );
}
