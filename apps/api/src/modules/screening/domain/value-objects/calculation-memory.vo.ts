import type { Decimal } from '@mf/shared-kernel';

import type {
  EbitTermName,
  SourceDocumentFacts,
  StatementFiguresFacts,
} from './company-facts.vo.js';
import type { RankPositions } from './ranking-marker.vo.js';
import type { MarketCapPriceFacts } from './universe-candidate.vo.js';

/** O valor da fórmula que a conta alimenta: um termo do EBIT LTM ou uma conta do balanço. */
export type MemoryAccountUse = EbitTermName | keyof StatementFiguresFacts;

/** DET-01: conta CVM usada, com o documento de onde veio. */
export interface MemoryAccount {
  readonly usedFor: MemoryAccountUse;
  readonly accountCode: string;
  readonly description: string;
  readonly value: Decimal;
  readonly document: SourceDocumentFacts;
}

/** DET-03: termo do EBIT LTM com o documento de onde veio. */
export interface MemoryEbitTerm {
  readonly term: EbitTermName;
  readonly value: Decimal;
  readonly document: SourceDocumentFacts;
}

export const CALCULATION_STEP_NAMES = [
  'ebitTtm',
  'netWorkingCapital',
  'tangibleCapital',
  'returnOnCapital',
  'marketCap',
  'netDebt',
  'enterpriseValue',
  'earningsYield',
] as const;

export type CalculationStepName = (typeof CALCULATION_STEP_NAMES)[number];

/** DET-03: um passo da fórmula, com o texto em pt-BR e o valor obtido, sem arredondar. */
export interface CalculationStep {
  readonly name: CalculationStepName;
  readonly formula: string;
  readonly value: Decimal;
}

/** RF-IND-05: memória de cálculo de uma linha, gravada no snapshot no momento do cálculo. */
export interface CalculationMemory {
  readonly accounts: readonly MemoryAccount[];
  /** DET-02. */
  readonly prices: readonly MarketCapPriceFacts[];
  /** Três termos quando vem de ITR; só `ebitAnnual` quando vem de DFP. */
  readonly ebitTerms: readonly MemoryEbitTerm[];
  readonly steps: readonly CalculationStep[];
  /** DET-04. */
  readonly positions: RankPositions;
}
