import type { ReactNode } from 'react';

const CVM_DATA = 'https://dados.cvm.gov.br/dados/CIA_ABERTA';
const ITR_URL = `${CVM_DATA}/DOC/ITR/DADOS/`;
const DFP_URL = `${CVM_DATA}/DOC/DFP/DADOS/`;
const CADASTRE_URL = `${CVM_DATA}/CAD/DADOS/cad_cia_aberta.csv`;
const FCA_URL = `${CVM_DATA}/DOC/FCA/DADOS/`;
const B3_MARKET_DATA = 'https://www.b3.com.br/pt_br';
const QUOTES_URL = `${B3_MARKET_DATA}/market-data-e-indices/servicos-de-dados/market-data/historico/mercado-a-vista/series-historicas/`;
const SECTORS_URL = `${B3_MARKET_DATA}/produtos-e-servicos/negociacao/renda-variavel/acoes/consultas/classificacao-setorial/`;

type ExternalLinkProps = { readonly href: string; readonly children: ReactNode };

function ExternalLink({ href, children }: ExternalLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-primary underline-offset-4 wrap-anywhere hover:underline"
    >
      {children}
    </a>
  );
}

/** UPL-01: o passo a passo de 02 §7. */
export function ImportInstructions() {
  return (
    <ol className="flex list-decimal flex-col gap-2 pl-5 text-body-sm">
      <li>
        <strong>Demonstrações (obrigatório):</strong> baixe{' '}
        <code>itr_cia_aberta_&lt;ano atual&gt;.zip</code> em{' '}
        <ExternalLink href={ITR_URL}>ITR da CVM</ExternalLink> e repita para o ano anterior. Faça o
        mesmo em <ExternalLink href={DFP_URL}>DFP da CVM</ExternalLink> para os dois últimos anos.
      </li>
      <li>
        <strong>Cadastro (obrigatório):</strong> baixe{' '}
        <ExternalLink href={CADASTRE_URL}>cad_cia_aberta.csv</ExternalLink>.
      </li>
      <li>
        <strong>Tickers (obrigatório):</strong> baixe{' '}
        <code>fca_cia_aberta_&lt;ano atual&gt;.zip</code> em{' '}
        <ExternalLink href={FCA_URL}>FCA da CVM</ExternalLink>.
      </li>
      <li>
        <strong>Cotações (obrigatório):</strong> em{' '}
        <ExternalLink href={QUOTES_URL}>séries históricas da B3</ExternalLink>, baixe a série anual
        do ano corrente, que contém todos os pregões até a data, ou as séries diárias dos últimos 2
        meses.
      </li>
      <li>
        <strong>Setores (recomendado):</strong> baixe a planilha em{' '}
        <ExternalLink href={SECTORS_URL}>classificação setorial da B3</ExternalLink>.
      </li>
      <li>
        Arraste os arquivos para a área abaixo. O sistema identifica o tipo pelo nome e pelo
        conteúdo, valida e mostra um resumo antes de você confirmar.
      </li>
    </ol>
  );
}
