import type { RankingSnapshotReadModel } from '../../src/modules/screening/application/read-models/ranking-snapshot.read-model.js';
import { toRankingSnapshotReadModel } from '../../src/modules/screening/application/read-models/ranking-snapshot.read-model.js';
import type { RankedCompany } from '../../src/modules/screening/domain/model/ranked-company.entity.js';
import { CalculationMemoryFactory } from '../../src/modules/screening/domain/services/calculation-memory.factory.js';
import { anAccountSource, itrEbitTerms } from './company-facts.builder.js';
import { localDate } from './dates.js';
import { anEligibleCompany } from './eligible-company.builder.js';
import {
  aRankedCompany,
  aRankingSnapshot,
  type RankedCompanyOptions,
} from './ranking-snapshot.builder.js';
import { aScreeningParameters } from './screening-parameters.builder.js';
import { aSourceDocument } from './source-document.builder.js';
import { decimal } from './statement-facts.builder.js';
import { aCalculationProvenance } from './universe-candidate.builder.js';

/** Balanço numa versão e entrega diferentes das do EBIT acumulado, para a exportação escolher. */
export const BALANCE_DOCUMENT = aSourceDocument({
  version: 2,
  receivedAt: localDate('2026-08-20'),
});

/**
 * Linha com os números de `anEligibleCompany()` (EBIT 300, CGL 490, capital tangível 1000,
 * VM 10040, dívida líquida −40, EV 10000) e imobilizado em duas contas: 400,25 + 110,004.
 */
export function anExportedCompany(options: RankedCompanyOptions = {}): RankedCompany {
  const ticker = options.ticker ?? 'WEGE3';
  const finalPosition = options.finalPosition ?? 1;
  const positions = {
    rocPosition: finalPosition,
    eyPosition: finalPosition,
    combinedRank: 2 * finalPosition,
    finalPosition,
    decile: 1,
  };
  const company = anEligibleCompany({
    ticker,
    cnpj: `cnpj-${ticker}`,
    provenance: aCalculationProvenance({
      document: BALANCE_DOCUMENT,
      ebitTerms: itrEbitTerms(),
      figureSources: {
        currentAssets: [
          anAccountSource({
            accountCode: '1.01',
            description: 'Ativo Circulante',
            value: decimal('1000'),
            document: BALANCE_DOCUMENT,
          }),
        ],
        fixedAssets: [
          anAccountSource({
            accountCode: '1.02.03.01',
            description: 'Imobilizado em Operação',
            value: decimal('400.25'),
            document: BALANCE_DOCUMENT,
          }),
          anAccountSource({
            accountCode: '1.02.03.02',
            description: 'Imobilizado Arrendado',
            value: decimal('110.004'),
            document: BALANCE_DOCUMENT,
          }),
        ],
      },
    }),
  });
  return aRankedCompany({
    memory: CalculationMemoryFactory.build({
      company,
      positions,
      settings: aScreeningParameters(),
    }),
    ...options,
    ticker,
    positions,
  });
}

/** Snapshot já lido, como o exportador o recebe. */
export function anExportedSnapshot(
  ...companies: readonly RankedCompany[]
): RankingSnapshotReadModel {
  return toRankingSnapshotReadModel(aRankingSnapshot({ companies }));
}
