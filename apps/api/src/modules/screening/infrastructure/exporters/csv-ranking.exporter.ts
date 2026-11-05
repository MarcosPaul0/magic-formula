import { LEGAL_DISCLAIMER } from '@mf/contracts';
import { Decimal } from '@mf/shared-kernel';

import type { RankingExportContent } from '../../application/ports/ranking-exporter.port.js';
import type {
  CalculationStepReadModel,
  RankedCompanyReadModel,
  RankingSnapshotReadModel,
  SourceDocumentReadModel,
} from '../../application/read-models/ranking-snapshot.read-model.js';
import type { EbitTermName } from '../../domain/value-objects/company-facts.vo.js';

const BYTE_ORDER_MARK = '\uFEFF';
const SEPARATOR = ';';
const LINE_BREAK = '\r\n';
const MONEY_PLACES = 2;
const PERCENT_PLACES = 2;
const ONE_HUNDRED = Decimal.fromInteger(100);
const EBIT_TERMS: readonly string[] = [
  'ebitYtd',
  'ebitAnnual',
  'ebitPreviousYtd',
] satisfies readonly EbitTermName[];

/**
 * EXP-03: colunas da tabela, selo Top 30 e memória resumida. O valor de mercado da memória é o
 * mesmo da coluna da tabela, e por isso aparece uma vez só.
 */
const HEADER = [
  'Posição final',
  'Ticker',
  'Nome',
  'Setor',
  'ROC (%)',
  'EY (%)',
  'Posição ROC',
  'Posição EY',
  'Pontuação combinada',
  'Decil',
  'Valor de mercado (R$)',
  'Liquidez média diária (R$)',
  'Marcações',
  'Top 30',
  'EBIT LTM (R$)',
  'CGL (R$)',
  'Imobilizado (R$)',
  'Capital tangível (R$)',
  'Dívida líquida (R$)',
  'EV (R$)',
  'Data de referência',
  'Versão',
  'Data de entrega',
] as const;

function storedDecimal(value: string): Decimal {
  const decimal = Decimal.fromString(value);
  if (!decimal.ok) throw decimal.error;
  return decimal.value;
}

/** EXP-04: decimal com vírgula; arredondar só aqui, na exportação (clean-code). */
function decimalCell(value: Decimal, places: number): string {
  return value.toFixed(places).replace('.', ',');
}

function moneyCell(value: string | undefined): string {
  return value === undefined ? '' : decimalCell(storedDecimal(value), MONEY_PLACES);
}

/** EXP-04: fração 0,1667 vira o número 16,67. */
function percentCell(value: string): string {
  return decimalCell(storedDecimal(value).times(ONE_HUNDRED), PERCENT_PLACES);
}

/** EXP-04: `AAAA-MM-DD` vira `DD/MM/AAAA`. */
function dateCell(value: string | undefined): string {
  if (value === undefined) return '';
  const [year, month, day] = value.split('-');
  return `${day ?? ''}/${month ?? ''}/${year ?? ''}`;
}

/** RFC 4180: aspas em volta e aspas internas dobradas quando o campo tem `;`, `"` ou quebra. */
function escapeField(field: string): string {
  return /[;"\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field;
}

function stepValue(
  steps: readonly CalculationStepReadModel[],
  name: CalculationStepReadModel['name'],
): string | undefined {
  return steps.find((step) => step.name === name)?.value;
}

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

function companyFields(company: RankedCompanyReadModel): readonly string[] {
  const { steps } = company.memory;
  const document = statementDocumentOf(company);
  return [
    String(company.finalPosition),
    company.ticker,
    company.name,
    company.sector ?? '',
    percentCell(company.returnOnCapital),
    percentCell(company.earningsYield),
    String(company.rocPosition),
    String(company.eyPosition),
    String(company.combinedRank),
    String(company.decile),
    moneyCell(company.marketCap),
    moneyCell(company.liquidity),
    company.markers.join(', '),
    company.isTopRanked ? 'Sim' : 'Não',
    moneyCell(stepValue(steps, 'ebitTtm')),
    moneyCell(stepValue(steps, 'netWorkingCapital')),
    moneyCell(fixedAssetsOf(company)),
    moneyCell(stepValue(steps, 'tangibleCapital')),
    moneyCell(stepValue(steps, 'netDebt')),
    moneyCell(stepValue(steps, 'enterpriseValue')),
    dateCell(document?.referenceDate),
    document === undefined ? '' : String(document.version),
    dateCell(document?.receivedAt),
  ];
}

function line(fields: readonly string[]): string {
  return fields.map(escapeField).join(SEPARATOR);
}

/** RF-EXP-01: CSV que abre certo no Excel em pt-BR (EXP-04), com o aviso legal na 1ª linha. */
export class CsvRankingExporter {
  export(snapshot: RankingSnapshotReadModel): Promise<RankingExportContent> {
    // EXP-07: na ordem da posição final, mesmo que a leitura venha em outra ordem.
    const companies = [...snapshot.companies].sort(
      (left, right) => left.finalPosition - right.finalPosition,
    );
    const lines = [
      line([LEGAL_DISCLAIMER]),
      line(HEADER),
      ...companies.map((company) => line(companyFields(company))),
    ];
    const text = `${BYTE_ORDER_MARK}${lines.join(LINE_BREAK)}${LINE_BREAK}`;
    return Promise.resolve({
      contentType: 'text/csv; charset=utf-8',
      content: new TextEncoder().encode(text),
    });
  }
}
