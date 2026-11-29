import type { RankableCompany } from '../../src/modules/screening/domain/services/magic-formula.ranker.js';
import type { UniverseMarker } from '../../src/modules/screening/domain/value-objects/universe-candidate.vo.js';
import { decimal } from './statement-facts.builder.js';

export interface RankableCompanyOptions {
  readonly ticker?: string;
  readonly returnOnCapital?: string;
  readonly earningsYield?: string;
  readonly ebitTtm?: string;
  readonly markers?: readonly UniverseMarker[];
}

export function aRankableCompany(options: RankableCompanyOptions = {}): RankableCompany {
  return {
    ticker: options.ticker ?? 'WEGE3',
    returnOnCapital: decimal(options.returnOnCapital ?? '0.3'),
    earningsYield: decimal(options.earningsYield ?? '0.1'),
    ebitTtm: decimal(options.ebitTtm ?? '100'),
    markers: options.markers ?? [],
  };
}

/** `count` empresas com ROC e EY decrescentes: a i-ésima fica na posição i. */
export function rankableCompanies(count: number, prefix = 'T'): readonly RankableCompany[] {
  return Array.from({ length: count }, (_, index) =>
    aRankableCompany({
      ticker: `${prefix}${String(index + 1).padStart(3, '0')}`,
      returnOnCapital: String(1000 - index),
      earningsYield: String(1000 - index),
    }),
  );
}
