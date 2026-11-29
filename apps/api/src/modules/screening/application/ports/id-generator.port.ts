/** Identificador novo para um agregado; a geração aleatória fica na infraestrutura. */
export interface IdGenerator {
  next(): string;
}
