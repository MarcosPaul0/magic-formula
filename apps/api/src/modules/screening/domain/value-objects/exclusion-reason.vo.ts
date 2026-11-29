/** 03 §1.1: os motivos, na ordem de avaliação U1→U10. */
export const EXCLUSION_REASONS = [
  'nao_listada',
  'sem_ticker_acao',
  'estrangeira_bdr',
  'setor_financeiro',
  'setor_utilidade_publica',
  'dados_desatualizados',
  'dados_incompletos',
  'baixa_liquidez',
  'valor_mercado_abaixo_minimo',
  'recuperacao_judicial',
  'capital_tangivel_nao_positivo',
  'ev_nao_positivo',
] as const;

export type ExclusionReason = (typeof EXCLUSION_REASONS)[number];

/** UNI-21: texto em pt-BR de cada motivo. */
export const EXCLUSION_REASON_TEXTS: Readonly<Record<ExclusionReason, string>> = {
  nao_listada: 'Empresa sem registro ativo na CVM',
  sem_ticker_acao: 'Sem ticker de ação ativo em Bolsa',
  estrangeira_bdr: 'Empresa estrangeira ou BDR',
  setor_financeiro: 'Setor financeiro, excluído pelo livro (p. 105)',
  setor_utilidade_publica: 'Setor de utilidade pública, excluído pelo livro (p. 105)',
  dados_desatualizados: 'Demonstração ausente ou mais antiga que a idade máxima',
  dados_incompletos: 'Faltam dados para calcular os indicadores',
  baixa_liquidez: 'Liquidez abaixo do mínimo',
  valor_mercado_abaixo_minimo: 'Valor de mercado abaixo do mínimo',
  recuperacao_judicial: 'Emissor em recuperação judicial, falência ou liquidação',
  capital_tangivel_nao_positivo: 'Capital tangível zero ou negativo',
  ev_nao_positivo: 'Valor da empresa zero ou negativo',
};

/** UNI-21: valor que causou a exclusão, pronto para exibir. */
export interface ExclusionEvidence {
  readonly label: string;
  readonly value: string;
}
