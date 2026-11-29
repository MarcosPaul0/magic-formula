import type { Decimal, LocalDate } from '@mf/shared-kernel';

import type { SectorExclusion } from '../policies/sector-exclusion.policy.js';
import type { EbitTermFacts, FigureSourcesFacts, SourceDocumentFacts } from './company-facts.vo.js';
import type { TickerFacts } from './ticker-facts.vo.js';

export type UniverseMarker =
  | 'resultado_recente'
  | 'preco_estimado'
  | 'quantidade_acoes_inferida'
  | 'quantidade_acoes_suspeita'
  | 'versao_vigente_sem_linhas'
  | 'setor_indefinido';

/** DET-02: ticker cujo preço multiplicou as ações de uma classe no valor de mercado. */
export interface MarketCapPriceFacts {
  readonly ticker: string;
  /** Classe das ações multiplicadas; difere da do ticker quando o preço é estimado. */
  readonly shareClass: 'ON' | 'PN';
  readonly price: Decimal;
  readonly tradeDate: LocalDate | undefined;
  /** Já com a escala inferida (AD-005), como entrou na conta. */
  readonly outstandingShares: Decimal;
}

/** RF-IND-05: de onde veio cada número, para a memória de cálculo. */
export interface CalculationProvenance {
  readonly document: SourceDocumentFacts;
  readonly figureSources: FigureSourcesFacts;
  readonly ebitTerms: readonly EbitTermFacts[];
  readonly marketCapPrices: readonly MarketCapPriceFacts[];
}

/** Empresa com tudo o que os filtros U1–U10 avaliam; o que não dá para calcular fica indefinido. */
export interface UniverseCandidate {
  readonly cnpj: string;
  readonly name: string;
  readonly status: string;
  readonly issuerStatus: string | undefined;
  readonly market: string | undefined;
  readonly sector: string | undefined;
  readonly sectorExclusion: SectorExclusion;
  readonly tickers: readonly TickerFacts[];
  readonly representativeTicker: string | undefined;
  readonly statementReferenceDate: LocalDate | undefined;
  readonly missingTerms: readonly string[];
  readonly liquidity: Decimal | undefined;
  readonly marketCap: Decimal | undefined;
  readonly ebitTtm: Decimal | undefined;
  readonly netWorkingCapital: Decimal | undefined;
  readonly tangibleCapital: Decimal | undefined;
  readonly netDebt: Decimal | undefined;
  readonly enterpriseValue: Decimal | undefined;
  readonly returnOnCapital: Decimal | undefined;
  readonly earningsYield: Decimal | undefined;
  readonly markers: readonly UniverseMarker[];
  readonly isPurchaseBlocked: boolean;
  readonly daysSinceResults: number | undefined;
  /** Indefinida sem demonstração. */
  readonly provenance: CalculationProvenance | undefined;
}
