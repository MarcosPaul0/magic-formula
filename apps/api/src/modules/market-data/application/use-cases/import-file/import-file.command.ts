import type { ImportSource } from '../../../domain/value-objects/import-source.vo.js';

export interface ImportFileCommand {
  readonly source: ImportSource;
  readonly filePath: string;
  /** Nome oficial do arquivo, gravado no registro; no upload, o nome original. */
  readonly fileName: string;
}
