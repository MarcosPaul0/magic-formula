import type { UniverseMarker } from './universe-candidate.vo.js';

/** 03 §3: `ebit_negativo` só existe no ranking; as marcações do universo seguem junto. */
export type RankingMarker = UniverseMarker | 'ebit_negativo';

/** Posições são inteiros: não são dinheiro nem percentual. */
export interface RankPositions {
  readonly rocPosition: number;
  readonly eyPosition: number;
  readonly combinedRank: number;
  readonly finalPosition: number;
  readonly decile: number;
}
