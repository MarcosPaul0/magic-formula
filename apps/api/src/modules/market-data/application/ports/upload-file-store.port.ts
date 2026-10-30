import type { Result } from '@mf/shared-kernel';

/** Arquivos enviados que esperam confirmação (UPL-05 e UPL-12). */
export interface UploadFileStore {
  /** Move o arquivo para a área da prévia, mantendo o nome original, e devolve o novo caminho. */
  save(previewId: string, sourcePath: string, fileName: string): Promise<Result<string>>;
  /** Apaga o que ainda houver da prévia; sem efeito se o arquivo já saiu. */
  delete(previewId: string): Promise<void>;
}
