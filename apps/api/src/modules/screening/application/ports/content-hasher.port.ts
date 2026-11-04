/** RNF-PRE-02: resumo do conteúdo canônico do snapshot; o SHA-256 fica na infraestrutura. */
export interface ContentHasher {
  hash(content: string): string;
}
