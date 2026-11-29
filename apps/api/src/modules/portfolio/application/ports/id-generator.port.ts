/** Identificador novo de plano, posição ou desvio; a geração aleatória fica na infraestrutura. */
export interface IdGenerator {
  next(): string;
}
