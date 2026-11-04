import type { Decimal } from '@mf/shared-kernel';

import type { ExclusionEvidence, ExclusionReason } from './exclusion-reason.vo.js';
import type { CalculationProvenance, UniverseMarker } from './universe-candidate.vo.js';

export interface EligibleCompany {
  readonly cnpj: string;
  readonly name: string;
  readonly ticker: string;
  readonly sector: string | undefined;
  readonly netWorkingCapital: Decimal;
  readonly tangibleCapital: Decimal;
  readonly netDebt: Decimal;
  readonly enterpriseValue: Decimal;
  readonly ebitTtm: Decimal;
  readonly marketCap: Decimal;
  readonly liquidity: Decimal;
  readonly returnOnCapital: Decimal;
  readonly earningsYield: Decimal;
  readonly markers: readonly UniverseMarker[];
  readonly isPurchaseBlocked: boolean;
  readonly daysSinceResults: number;
  readonly provenance: CalculationProvenance;
}

export interface ExcludedCompany {
  readonly cnpj: string;
  readonly name: string;
  readonly ticker: string | undefined;
  readonly reason: ExclusionReason;
  readonly reasonText: string;
  readonly evidence: readonly ExclusionEvidence[];
}

export interface UniverseListing {
  readonly eligible: readonly EligibleCompany[];
  readonly excluded: readonly ExcludedCompany[];
}
