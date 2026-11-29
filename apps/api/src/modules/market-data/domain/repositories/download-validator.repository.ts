export interface DownloadValidator {
  readonly etag: string | undefined;
  readonly lastModified: string | undefined;
}

/** DL-03: validadores da última importação bem-sucedida de cada URL. */
export interface DownloadValidatorRepository {
  find(url: string): Promise<DownloadValidator | undefined>;
  save(url: string, validator: DownloadValidator): Promise<void>;
}
