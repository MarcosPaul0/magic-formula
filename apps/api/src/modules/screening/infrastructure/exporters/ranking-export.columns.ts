import { Decimal } from '@mf/shared-kernel';

import type {
  CalculationStepReadModel,
  RankedCompanyReadModel,
  SourceDocumentReadModel,
} from '../../application/read-models/ranking-snapshot.read-model.js';
import type { EbitTermName } from '../../domain/value-objects/company-facts.vo.js';

/** Cada formato escreve o tipo do seu jeito: texto no CSV (EXP-04), número no XLSX (EXP-05). */
export type ExportCellType = 'integer' | 'text' | 'money' | 'percent' | 'date';

export interface RankingExportColumn {
  readonly header: string;
  readonly type: ExportCellType;
  /** Decimais em `string` sem arredondar, datas `AAAA-MM-DD`; indefinido é célula vazia. */
  readonly valueOf: (company: RankedCompanyReadModel) => string | undefined;
}

const EBIT_TERMS: readonly string[] = [
  'ebitYtd',
  'ebitAnnual',
  'ebitPreviousYtd',
] satisfies readonly EbitTermName[];

function storedDecimal(value: string): Decimal {
  const decimal = Decimal.fromString(value);
  if (!decimal.ok) throw decimal.error;
  return decimal.value;
}

function stepValue(
  name: CalculationStepReadModel['name'],
): (company: RankedCompanyReadModel) => string | undefined {
  return (company) => company.memory.steps.find((step) => step.name === name)?.value;
}

/** EXP-03: o imobilizado é a soma das contas usadas como `fixedAssets`. */
function fixedAssetsOf(company: RankedCompanyReadModel): string | undefined {
  const accounts = company.memory.accounts.filter(({ usedFor }) => usedFor === 'fixedAssets');
  if (accounts.length === 0) return undefined;
  return accounts
    .reduce((sum, account) => sum.plus(storedDecimal(account.value)), Decimal.ZERO)
    .toString();
}

/** A demonstração do balanço; sem conta de balanço, a do primeiro termo do EBIT LTM. */
function statementDocumentOf(company: RankedCompanyReadModel): SourceDocumentReadModel | undefined {
  const { accounts, ebitTerms } = company.memory;
  const balanceAccount = accounts.find(({ usedFor }) => !EBIT_TERMS.includes(usedFor));
  return balanceAccount?.document ?? ebitTerms[0]?.document;
}

/**
 * EXP-03: colunas da tabela, selo Top 30 e memória resumida, na ordem do arquivo. O valor de
 * mercado da memória é o mesmo da coluna da tabela, e por isso aparece uma vez só.
 */
export const RANKING_EXPORT_COLUMNS: readonly RankingExportColumn[] = [
  { header: 'Posição final', type: 'integer', valueOf: (row) => String(row.finalPosition) },
  { header: 'Ticker', type: 'text', valueOf: (row) => row.ticker },
  { header: 'Nome', type: 'text', valueOf: (row) => row.name },
  { header: 'Setor', type: 'text', valueOf: (row) => row.sector },
  { header: 'ROC (%)', type: 'percent', valueOf: (row) => row.returnOnCapital },
  { header: 'EY (%)', type: 'percent', valueOf: (row) => row.earningsYield },
  { header: 'Posição ROC', type: 'integer', valueOf: (row) => String(row.rocPosition) },
  { header: 'Posição EY', type: 'integer', valueOf: (row) => String(row.eyPosition) },
  { header: 'Pontuação combinada', type: 'integer', valueOf: (row) => String(row.combinedRank) },
  { header: 'Decil', type: 'integer', valueOf: (row) => String(row.decile) },
  { header: 'Valor de mercado (R$)', type: 'money', valueOf: (row) => row.marketCap },
  { header: 'Liquidez média diária (R$)', type: 'money', valueOf: (row) => row.liquidity },
  { header: 'Marcações', type: 'text', valueOf: (row) => row.markers.join(', ') },
  { header: 'Top 30', type: 'text', valueOf: (row) => (row.isTopRanked ? 'Sim' : 'Não') },
  { header: 'EBIT LTM (R$)', type: 'money', valueOf: stepValue('ebitTtm') },
  { header: 'CGL (R$)', type: 'money', valueOf: stepValue('netWorkingCapital') },
  { header: 'Imobilizado (R$)', type: 'money', valueOf: fixedAssetsOf },
  { header: 'Capital tangível (R$)', type: 'money', valueOf: stepValue('tangibleCapital') },
  { header: 'Dívida líquida (R$)', type: 'money', valueOf: stepValue('netDebt') },
  { header: 'EV (R$)', type: 'money', valueOf: stepValue('enterpriseValue') },
  {
    header: 'Data de referência',
    type: 'date',
    valueOf: (row) => statementDocumentOf(row)?.referenceDate,
  },
  {
    header: 'Versão',
    type: 'integer',
    valueOf: (row) => {
      const document = statementDocumentOf(row);
      return document && String(document.version);
    },
  },
  {
    header: 'Data de entrega',
    type: 'date',
    valueOf: (row) => statementDocumentOf(row)?.receivedAt,
  },
];
