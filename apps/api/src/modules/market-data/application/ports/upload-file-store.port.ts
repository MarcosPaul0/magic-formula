/** Arquivos enviados que esperam confirmação (UPL-05 e UPL-12). */
export interface UploadFileStore {
  /** Apaga o que ainda houver da prévia; sem efeito se o arquivo já saiu. */
  delete(previewId: string): Promise<void>;
}
