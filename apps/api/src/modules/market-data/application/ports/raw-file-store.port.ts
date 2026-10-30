import type { Result } from '@mf/shared-kernel';

/** `data/raw/`: guarda só o último arquivo de cada nome (decisão da spec). */
export interface RawFileStore {
  /** Move o arquivo para o repositório e devolve o novo caminho. */
  save(sourcePath: string, fileName: string): Promise<Result<string>>;
}
