import type {
  CalculationMemory,
  CalculationStep,
  MemoryAccount,
} from '../value-objects/calculation-memory.vo.js';
import type {
  AccountSourceFacts,
  EbitTermFacts,
  StatementFiguresFacts,
} from '../value-objects/company-facts.vo.js';
import type { RankPositions } from '../value-objects/ranking-marker.vo.js';
import type { ScreeningParameters } from '../value-objects/screening-parameters.vo.js';
import type { EligibleCompany } from '../value-objects/universe-listing.vo.js';

export type CalculationMemorySettings = Pick<
  ScreeningParameters,
  'floorNegativeWorkingCapital' | 'includeLeasesInDebt' | 'includeMinorityInterestInEv'
>;

export interface CalculationMemoryInput {
  readonly company: EligibleCompany;
  readonly positions: RankPositions;
  readonly settings: CalculationMemorySettings;
}

/** Ordem de exibição das contas do balanço: a das fórmulas de 03 §2.2 e §2.4. */
const FIGURE_ORDER: readonly (keyof StatementFiguresFacts)[] = [
  'currentAssets',
  'cash',
  'financialInvestments',
  'currentLiabilities',
  'currentLoans',
  'fixedAssets',
  'nonCurrentLoans',
  'leaseLiabilities',
  'minorityInterest',
  'equity',
];

function accountOf(usedFor: MemoryAccount['usedFor'], source: AccountSourceFacts): MemoryAccount {
  return { usedFor, ...source };
}

function accountsOf(company: EligibleCompany): readonly MemoryAccount[] {
  const { ebitTerms, figureSources } = company.provenance;
  return [
    ...ebitTerms.flatMap((term) => term.sources.map((source) => accountOf(term.term, source))),
    ...FIGURE_ORDER.flatMap((figure) =>
      (figureSources[figure] ?? []).map((source) => accountOf(figure, source)),
    ),
  ];
}

/** 03 §2.1: DFP traz o exercício inteiro; ITR soma o ano corrente e tira o mesmo período anterior. */
function ebitFormula(ebitTerms: readonly EbitTermFacts[]): string {
  if (ebitTerms.length === 1) return 'EBIT LTM = EBIT do exercício (DFP)';
  return (
    'EBIT LTM = EBIT acumulado no ano + EBIT do último exercício − ' +
    'EBIT acumulado no mesmo período do ano anterior'
  );
}

function tangibleCapitalFormula(settings: CalculationMemorySettings): string {
  // [Adaptação B3] CGL negativo vale zero quando o parâmetro está ligado (03 §2.2).
  const workingCapital = settings.floorNegativeWorkingCapital ? 'max(CGL; 0)' : 'CGL';
  return `Capital tangível = ${workingCapital} + imobilizado`;
}

function netDebtFormula(settings: CalculationMemorySettings): string {
  const base =
    'Dívida líquida = empréstimos de curto prazo + empréstimos de longo prazo − caixa − ' +
    'aplicações financeiras';
  const leases = settings.includeLeasesInDebt ? ' + arrendamentos' : '';
  const minorities = settings.includeMinorityInterestInEv ? ' + participação de minoritários' : '';
  return `${base}${leases}${minorities}`;
}

function stepsOf(
  company: EligibleCompany,
  settings: CalculationMemorySettings,
): readonly CalculationStep[] {
  return [
    { name: 'ebitTtm', formula: ebitFormula(company.provenance.ebitTerms), value: company.ebitTtm },
    {
      name: 'netWorkingCapital',
      formula:
        'CGL = (ativo circulante − caixa − aplicações financeiras) − ' +
        '(passivo circulante − empréstimos de curto prazo)',
      value: company.netWorkingCapital,
    },
    {
      name: 'tangibleCapital',
      formula: tangibleCapitalFormula(settings),
      value: company.tangibleCapital,
    },
    {
      name: 'returnOnCapital',
      formula: 'ROC = EBIT LTM ÷ capital tangível',
      value: company.returnOnCapital,
    },
    {
      name: 'marketCap',
      formula: 'Valor de mercado = Σ ações em circulação × preço, por classe',
      value: company.marketCap,
    },
    { name: 'netDebt', formula: netDebtFormula(settings), value: company.netDebt },
    {
      name: 'enterpriseValue',
      formula: 'EV = valor de mercado + dívida líquida',
      value: company.enterpriseValue,
    },
    { name: 'earningsYield', formula: 'EY = EBIT LTM ÷ EV', value: company.earningsYield },
  ];
}

/**
 * RF-IND-05: memória de uma linha do ranking, com os valores exatos que entraram na conta.
 * SPEC_DEVIATION: recebe a `EligibleCompany`, e não o `UniverseCandidate` do design.
 * Reason: só a elegível garante todos os valores definidos, sem checagens repetidas.
 */
export const CalculationMemoryFactory = {
  build({ company, positions, settings }: CalculationMemoryInput): CalculationMemory {
    return {
      accounts: accountsOf(company),
      prices: company.provenance.marketCapPrices,
      ebitTerms: company.provenance.ebitTerms.map(({ term, value, document }) => ({
        term,
        value,
        document,
      })),
      steps: stepsOf(company, settings),
      positions,
    };
  },
};
