/** Mede a duração fora do domínio: o relógio de alta resolução fica na infraestrutura. */
export interface Stopwatch {
  /** Inicia a medição; a função devolvida diz os milissegundos passados. */
  start(): () => number;
}
