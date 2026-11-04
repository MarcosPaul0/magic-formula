import type { Decimal, LocalDate } from '@mf/shared-kernel';

export type TickerShareClass = 'ON' | 'PN' | 'UNIT' | 'BDR';

export interface TickerFacts {
  readonly ticker: string;
  readonly shareClass: TickerShareClass;
  readonly isActive: boolean;
  readonly market: string | undefined;
  /** `ESPECI` do último pregão cotado; U3 usa o prefixo `DR`. */
  readonly specification: string | undefined;
  /** Indefinido quando o ticker está sem preço (PIT-05). */
  readonly lastClose: Decimal | undefined;
  /** RF-IND-05: pregão do último negócio; indefinido se o ticker não foi cotado no período lido. */
  readonly lastTradeDate: LocalDate | undefined;
  readonly averageVolume: Decimal;
  readonly averageQuantity: Decimal;
}

const BOLSA_MARKET = 'Bolsa';

/** 03 §1.1 U2: ação ON, PN ou UNIT ativa em Bolsa. */
export function isEligibleShareTicker(ticker: TickerFacts): boolean {
  return ticker.shareClass !== 'BDR' && ticker.isActive && ticker.market === BOLSA_MARKET;
}

/** UNI-17: maior volume médio primeiro; o desempate alfabético mantém o resultado determinístico. */
export function byLiquidityThenTicker(left: TickerFacts, right: TickerFacts): number {
  const byVolume = right.averageVolume.compareTo(left.averageVolume);
  if (byVolume !== 0) return byVolume;
  return left.ticker < right.ticker ? -1 : 1;
}
