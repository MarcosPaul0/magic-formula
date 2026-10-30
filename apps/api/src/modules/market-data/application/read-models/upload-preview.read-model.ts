import type { ImportSource } from '../../domain/value-objects/import-source.vo.js';

/** UPL-03: datas em `YYYY-MM-DD`; contagem indefinida quando não se aplica ao tipo. */
export interface UploadPreviewReadModel {
  readonly previewId: string;
  readonly fileName: string;
  readonly detectedType: ImportSource;
  readonly coveredPeriod: { readonly start: string; readonly end: string } | undefined;
  readonly companyCount: number | undefined;
  readonly tickerCount: number | undefined;
  readonly recordCount: number;
  readonly warningCount: number;
}
