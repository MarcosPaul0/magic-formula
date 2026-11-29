import type { Result } from '@mf/shared-kernel';

import type { ImportSource } from '../../domain/value-objects/import-source.vo.js';

/** RF-ING-07 / 02 §7: identifica o arquivo enviado pelo nome e pelo conteúdo. */
export interface FileTypeDetector {
  /** `fileName` é o nome original do upload; o arquivo em disco pode ter outro. */
  detect(filePath: string, fileName: string): Promise<Result<ImportSource>>;
}
