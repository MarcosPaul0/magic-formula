import type {
  ExclusionEvidence,
  ExclusionReason,
} from '../../domain/value-objects/exclusion-reason.vo.js';
import type { UniverseMarker } from '../../domain/value-objects/universe-candidate.vo.js';

/** Decimais em `string`, sem arredondar: quem formata é a tela. */
export interface EligibleCompanyReadModel {
  readonly cnpj: string;
  readonly name: string;
  readonly ticker: string;
  readonly sector: string | undefined;
  readonly netWorkingCapital: string;
  readonly tangibleCapital: string;
  readonly netDebt: string;
  readonly enterpriseValue: string;
  readonly ebitTtm: string;
  readonly marketCap: string;
  readonly liquidity: string;
  readonly returnOnCapital: string;
  readonly earningsYield: string;
  readonly markers: readonly UniverseMarker[];
  readonly isPurchaseBlocked: boolean;
  readonly daysSinceResults: number;
}

export interface ExcludedCompanyReadModel {
  readonly cnpj: string;
  readonly name: string;
  readonly ticker: string | undefined;
  readonly reasonCode: ExclusionReason;
  readonly reasonText: string;
  readonly evidence: readonly ExclusionEvidence[];
}

export interface ExclusionReasonEntryReadModel {
  readonly code: ExclusionReason;
  readonly text: string;
}

export interface UniverseReadModel {
  readonly asOf: string;
  readonly eligible: readonly EligibleCompanyReadModel[];
  readonly excluded: readonly ExcludedCompanyReadModel[];
  readonly reasons: readonly ExclusionReasonEntryReadModel[];
}
