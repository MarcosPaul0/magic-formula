import {
  type ExcludedCompanyDto,
  type ExclusionReasonDto,
  ExclusionReasonSchema,
} from '@mf/contracts';

/**
 * A API só devolve o texto dos motivos que aparecem na lista; o filtro oferece os 12 (WEB-09).
 * Estes textos servem só ao motivo sem nenhuma empresa nesta data-base.
 */
const TEXT_WITHOUT_COMPANIES: Readonly<Record<ExclusionReasonDto, string>> = {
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

export type ReasonOption = {
  readonly reason: ExclusionReasonDto;
  readonly text: string;
  readonly count: number;
};

/** Os 12 motivos, na ordem U1→U10, com a contagem derivada da lista recebida. */
export function reasonOptions(companies: readonly ExcludedCompanyDto[]): readonly ReasonOption[] {
  return ExclusionReasonSchema.options.map((reason) => {
    const ofReason = companies.filter((company) => company.reasonCode === reason);
    return {
      reason,
      text: ofReason[0]?.reasonText ?? TEXT_WITHOUT_COMPANIES[reason],
      count: ofReason.length,
    };
  });
}
