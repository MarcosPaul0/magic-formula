import { buildZip } from './zip-file.builder.js';

const HEADER =
  'CNPJ_Companhia;Data_Referencia;Versao;ID_Documento;Nome_Empresarial;Valor_Mobiliario;Sigla_Classe_Acao_Preferencial;Classe_Acao_Preferencial;Codigo_Negociacao;Composicao_BDR_Unit;Mercado;Sigla_Entidade_Administradora;Entidade_Administradora;Data_Inicio_Negociacao;Data_Fim_Negociacao;Segmento;Data_Inicio_Listagem;Data_Fim_Listagem';

export interface FcaRowOptions {
  readonly cnpj: string;
  readonly code: string;
  readonly security?: string;
}

export function anFcaRow({ cnpj, code, security = 'Ações Ordinárias' }: FcaRowOptions): string {
  return `${cnpj};2026-01-01;1;1;X;${security};;;${code};;Bolsa;B3;B3;2020-01-01;;Novo Mercado;2020-01-01;`;
}

/** ZIP mínimo do FCA, em Latin-1 e CRLF como o original. */
export function buildFcaZip(rows: readonly string[]): Buffer {
  const csv = [HEADER, ...rows, ''].join('\r\n');
  const name = 'fca_cia_aberta_valor_mobiliario_2026.csv';
  return buildZip([{ name, data: Buffer.from(csv, 'latin1') }]);
}
