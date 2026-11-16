import type { TrancheDto } from '@mf/contracts';

import { tranchePurchasesExportUrl, type TranchePurchasesFormat } from '../api/queries';

import { Button } from '@/components/ui/button';

const EXPORTS: readonly (readonly [TranchePurchasesFormat, string])[] = [
  ['csv', 'Exportar CSV'],
  ['pdf', 'Exportar PDF'],
];

type Props = {
  readonly tranche: TrancheDto;
  readonly isGenerating: boolean;
  readonly onGenerate: () => void;
};

/** REC-01, REC-13 e RF-EXP-02: gerar, gerar de novo e exportar, na tela do lote (WEB-02). */
export function TrancheActions({ tranche, isGenerating, onGenerate }: Props) {
  const { recommendation } = tranche;
  return (
    <div className="flex flex-wrap gap-2">
      {recommendation === null && (
        <Button disabled={isGenerating} onClick={onGenerate}>
          Gerar recomendação
        </Button>
      )}
      {recommendation !== null && !recommendation.isLocked && (
        <Button variant="secondary" disabled={isGenerating} onClick={onGenerate}>
          Gerar novamente
        </Button>
      )}
      {recommendation !== null &&
        EXPORTS.map(([format, label]) => (
          <Button key={format} variant="secondary" asChild>
            <a href={tranchePurchasesExportUrl(tranche.number, format)} download>
              {label}
            </a>
          </Button>
        ))}
    </div>
  );
}
