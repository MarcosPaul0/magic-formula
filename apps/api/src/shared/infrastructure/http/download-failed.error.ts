import { DomainError } from '@mf/shared-kernel';

export class DownloadFailedError extends DomainError {
  constructor(url: string, reason: string) {
    super(
      'DOWNLOAD_FAILED',
      `Não foi possível baixar ${url}: ${reason}. Tente de novo mais tarde ou envie o arquivo pela tela Dados.`,
      { url, reason },
    );
  }
}
