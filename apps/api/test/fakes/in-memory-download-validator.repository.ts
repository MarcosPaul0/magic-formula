import type {
  DownloadValidator,
  DownloadValidatorRepository,
} from '../../src/modules/market-data/domain/repositories/download-validator.repository.js';

export class InMemoryDownloadValidatorRepository implements DownloadValidatorRepository {
  readonly validators = new Map<string, DownloadValidator>();

  find(url: string): Promise<DownloadValidator | undefined> {
    return Promise.resolve(this.validators.get(url));
  }

  save(url: string, validator: DownloadValidator): Promise<void> {
    this.validators.set(url, validator);
    return Promise.resolve();
  }
}
