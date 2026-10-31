import type { Decimal, LocalDate } from '@mf/shared-kernel';

import type { SectorExclusion } from '../policies/sector-exclusion.policy.js';
import type { TickerFacts } from './ticker-facts.vo.js';

export type UniverseMarker =
  | 'resultado_recente'
  | 'preco_estimado'
  | 'quantidade_acoes_inferida'
  | 'quantidade_acoes_suspeita'
  | 'versao_vigente_sem_linhas'
  | 'setor_indefinido';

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
}
