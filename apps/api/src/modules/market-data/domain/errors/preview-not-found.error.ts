import { DomainError } from '@mf/shared-kernel';

/** UPL-12 e UPL-13. */
export class PreviewNotFoundError extends DomainError {
  constructor(previewId: string) {
    super(
      'MARKET_DATA_PREVIEW_NOT_FOUND',
      'A prévia não existe ou expirou depois de 24 horas. Envie o arquivo de novo.',
      { previewId },
    );
  }
}
