import { DomainError, err, ok, type Result } from '@mf/shared-kernel';

import type { FileTypeDetector } from '../../src/modules/market-data/application/ports/file-type-detector.port.js';
import type { ImportSource } from '../../src/modules/market-data/domain/value-objects/import-source.vo.js';

class ScriptedDetectionError extends DomainError {
  constructor(fileName: string) {
    super('MARKET_DATA_UNKNOWN_FILE_LAYOUT', `Conteúdo de ${fileName} não reconhecido.`);
  }
}

/** Devolve o tipo combinado; os nomes em `rejected` são recusados. */
export class FakeFileTypeDetector implements FileTypeDetector {
  readonly rejected = new Set<string>();

  constructor(private readonly detectedType: ImportSource = 'B3_QUOTES') {}

  detect(_filePath: string, fileName: string): Promise<Result<ImportSource>> {
    if (this.rejected.has(fileName))
      return Promise.resolve(err(new ScriptedDetectionError(fileName)));
    return Promise.resolve(ok(this.detectedType));
  }
}
