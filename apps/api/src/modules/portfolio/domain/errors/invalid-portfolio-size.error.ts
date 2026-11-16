import { DomainError } from '@mf/shared-kernel';

/** PLN-03, livro p. 102. */
export class InvalidPortfolioSizeError extends DomainError {
  constructor(value: number) {
    super(
      'PORTFOLIO_INVALID_SIZE',
      'Tamanho da carteira deve estar entre 20 e 30 ações (livro p. 102)',
      {
        value,
      },
    );
  }
}
