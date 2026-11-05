import type { RankedCompanyDto } from '@mf/contracts';

/** Assumption da E3: 50 linhas por página mantêm o Top 30 numa página só. */
export const RANKING_PAGE_SIZE = 50;

export type RankingComparator = (left: RankedCompanyDto, right: RankedCompanyDto) => number;

export type RankingSortColumn =
  | 'finalPosition'
  | 'ticker'
  | 'name'
  | 'sector'
  | 'returnOnCapital'
  | 'earningsYield'
  | 'rocPosition'
  | 'eyPosition'
  | 'combinedRank'
  | 'decile'
  | 'marketCap'
  | 'liquidity';

const DIACRITICS = /\p{Diacritic}/gu;

function normalizeForSearch(text: string): string {
  return text.normalize('NFD').replace(DIACRITICS, '').toLocaleLowerCase('pt-BR').trim();
}

/** WEB-08: ticker ou nome contém o texto, sem diferenciar caixa nem acento. */
export function matchesRankingSearch(company: RankedCompanyDto, query: string): boolean {
  const needle = normalizeForSearch(query);
  if (needle === '') return true;
  return [company.ticker, company.name].some((text) => normalizeForSearch(text).includes(needle));
}

type DecimalParts = {
  readonly isNegative: boolean;
  readonly integer: string;
  readonly fraction: string;
};

function partsOf(value: string): DecimalParts {
  const digits = value.startsWith('-') ? value.slice(1) : value;
  const [integerPart = '0', fractionPart = ''] = digits.split('.');
  const integer = integerPart.replace(/^0+(?=\d)/, '');
  const fraction = fractionPart.replace(/0+$/, '');
  const isZero = integer === '0' && fraction === '';
  return { isNegative: value.startsWith('-') && !isZero, integer, fraction };
}

function compareMagnitude(left: DecimalParts, right: DecimalParts): number {
  if (left.integer.length !== right.integer.length) {
    return left.integer.length - right.integer.length;
  }
  if (left.integer !== right.integer) return left.integer < right.integer ? -1 : 1;
  const width = Math.max(left.fraction.length, right.fraction.length);
  const leftFraction = left.fraction.padEnd(width, '0');
  const rightFraction = right.fraction.padEnd(width, '0');
  if (leftFraction === rightFraction) return 0;
  return leftFraction < rightFraction ? -1 : 1;
}

/** Compara decimais da API pelos dígitos, sem converter para `number` (frontend-react.md). */
export function compareDecimalStrings(left: string, right: string): number {
  const leftParts = partsOf(left);
  const rightParts = partsOf(right);
  if (leftParts.isNegative !== rightParts.isNegative) return leftParts.isNegative ? -1 : 1;
  const magnitude = compareMagnitude(leftParts, rightParts);
  return leftParts.isNegative ? -magnitude : magnitude;
}

function compareText(left: string, right: string): number {
  return left.localeCompare(right, 'pt-BR');
}

function compareOptionalText(left: string | null, right: string | null): number {
  if (left === right) return 0;
  if (left === null) return 1;
  if (right === null) return -1;
  return compareText(left, right);
}

type PositionColumn = 'finalPosition' | 'rocPosition' | 'eyPosition' | 'combinedRank' | 'decile';
type DecimalColumn = 'returnOnCapital' | 'earningsYield' | 'marketCap' | 'liquidity';

const byPosition =
  (column: PositionColumn): RankingComparator =>
  (left, right) =>
    left[column] - right[column];

const byDecimal =
  (column: DecimalColumn): RankingComparator =>
  (left, right) =>
    compareDecimalStrings(left[column], right[column]);

/** WEB-07: comparação crescente; a tabela inverte para a ordem decrescente. */
export const rankingComparators: Readonly<Record<RankingSortColumn, RankingComparator>> = {
  finalPosition: byPosition('finalPosition'),
  ticker: (left, right) => compareText(left.ticker, right.ticker),
  name: (left, right) => compareText(left.name, right.name),
  sector: (left, right) => compareOptionalText(left.sector, right.sector),
  returnOnCapital: byDecimal('returnOnCapital'),
  earningsYield: byDecimal('earningsYield'),
  rocPosition: byPosition('rocPosition'),
  eyPosition: byPosition('eyPosition'),
  combinedRank: byPosition('combinedRank'),
  decile: byPosition('decile'),
  marketCap: byDecimal('marketCap'),
  liquidity: byDecimal('liquidity'),
};

/** WEB-09: "Página X de Y"; uma tabela vazia ainda está na página 1 de 1. */
export function pageLabel(pageIndex: number, rowCount: number): string {
  const pageCount = Math.max(1, Math.ceil(rowCount / RANKING_PAGE_SIZE));
  return `Página ${String(pageIndex + 1)} de ${String(pageCount)}`;
}
