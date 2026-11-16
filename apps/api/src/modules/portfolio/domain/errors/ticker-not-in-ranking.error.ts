import { DomainError } from '@mf/shared-kernel';

/** DEV-05: compra fora da recomendação só com ticker do snapshot do lote. */
export class TickerNotInRankingError extends DomainError {
  constructor(ticker: string) {
    super('PORTFOLIO_TICKER_NOT_IN_RANKING', `${ticker} não está no ranking deste lote`, {
      ticker,
    });
  }
}
