import type { Result } from '@mf/shared-kernel';

import type { StatementType } from '../../domain/model/financial-statement.aggregate.js';
import type { CdiRequestWindow } from '../../domain/services/cdi-request.planner.js';
import type { QuoteUpdatePlan } from '../../domain/services/quote-update.planner.js';
import type { ImportSource } from '../../domain/value-objects/import-source.vo.js';

/** O que pedir às fontes oficiais de 02; a URL é detalhe do provedor (DL-10). */
export type SourceRequest =
  | { readonly kind: 'companies' }
  | { readonly kind: 'tickers'; readonly year: number }
  | { readonly kind: 'statements'; readonly statementType: StatementType; readonly year: number }
  | { readonly kind: 'quotes'; readonly plan: QuoteUpdatePlan }
  | { readonly kind: 'cdi'; readonly windows: readonly CdiRequestWindow[] };

/** DL-03: validadores que só valem depois que o arquivo foi importado. */
export interface DownloadReceipt {
  readonly url: string;
  readonly etag: string | undefined;
  readonly lastModified: string | undefined;
}

export interface SourceFile {
  readonly importSource: ImportSource;
  readonly filePath: string;
  readonly fileName: string;
  readonly receipt: DownloadReceipt | undefined;
}

export type SourceFetch =
  | { readonly kind: 'files'; readonly files: readonly SourceFile[] }
  /** DL-04: a fonte respondeu 304. */
  | { readonly kind: 'not-modified' }
  /** COT-09 e janela vazia do SGS: não houve pregão ou ponto novo, e isso não é falha. */
  | { readonly kind: 'no-new-data' }
  /** A fonte respondeu 404 para um arquivo que deveria existir. */
  | { readonly kind: 'not-published' };

export interface SourceFileProvider {
  fetch(request: SourceRequest): Promise<Result<SourceFetch>>;
  /** Uma importação com falha não confirma, e a próxima execução baixa o arquivo de novo. */
  confirmImported(file: SourceFile): Promise<void>;
  /** DL-14: apaga os baixados que não serão importados. */
  discard(files: readonly SourceFile[]): Promise<void>;
}
