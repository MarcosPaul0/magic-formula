import type { Result } from '@mf/shared-kernel';

export interface ParsedFile<TRecord> {
  readonly records: readonly TRecord[];
  /** Linhas ignoradas que o usuário precisa saber que existem (UPL-03). */
  readonly warningCount: number;
}

/**
 * ACL de um arquivo oficial: lê em streaming, valida até o fim e só então devolve os registros.
 * Não toca no banco. Arquivo inexistente é falha de infraestrutura e lança exceção.
 */
export interface FileParser<TRecord> {
  /** REG-01: muda quando a leitura do arquivo muda, para auditar o que foi importado. */
  readonly parserVersion: string;
  parse(filePath: string): Promise<Result<ParsedFile<TRecord>>>;
}
