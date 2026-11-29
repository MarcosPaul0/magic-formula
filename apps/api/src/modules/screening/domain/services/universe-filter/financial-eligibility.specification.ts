import type { Decimal } from '@mf/shared-kernel';

import type { EligibilitySpecification } from './eligibility.specification.js';

/** Espera `≥`: quem fica exatamente no mínimo continua elegível (edge case da spec). */
function isAtLeast(value: Decimal | undefined, minimum: Decimal): boolean {
  return value !== undefined && value.compareTo(minimum) >= 0;
}

function textOf(value: Decimal | undefined): string {
  return value?.toString() ?? 'não calculado';
}

const MISSING_TERM_LABELS: Readonly<Record<string, string>> = {
  ebitAnnual: 'EBIT do exercício anterior',
  ebitYtd: 'EBIT acumulado no exercício',
  ebitPreviousYtd: 'EBIT acumulado no exercício anterior',
  ebitTtm: 'EBIT dos últimos 12 meses',
  currentAssets: 'Ativo circulante',
  cash: 'Caixa e equivalentes',
  financialInvestments: 'Aplicações financeiras',
  currentLiabilities: 'Passivo circulante',
  currentLoans: 'Empréstimos de curto prazo',
  nonCurrentLoans: 'Empréstimos de longo prazo',
  fixedAssets: 'Imobilizado',
  shares: 'Composição do capital',
  price: 'Preço de todas as classes',
};

/** U6, 03 §1.1: nota 48. */
export const CompleteDataSpecification: EligibilitySpecification = {
  reason: 'dados_incompletos',
  isSatisfiedBy: ({ missingTerms }) => missingTerms.length === 0,
  evidenceOf: ({ missingTerms }) =>
    missingTerms.map((term) => ({
      label: 'Termo faltante',
      value: MISSING_TERM_LABELS[term] ?? term,
    })),
};

/** U7, 03 §1.3: nota 48. */
export function liquiditySpecification(settings: {
  readonly minDailyLiquidity: Decimal;
}): EligibilitySpecification {
  return {
    reason: 'baixa_liquidez',
    isSatisfiedBy: ({ liquidity }) => isAtLeast(liquidity, settings.minDailyLiquidity),
    evidenceOf: ({ liquidity }) => [
      { label: 'Volume médio diário', value: textOf(liquidity) },
      { label: 'Liquidez mínima', value: settings.minDailyLiquidity.toString() },
    ],
  };
}

/** U8, 03 §1.4: livro p. 56 e p. 104. */
export function marketCapSpecification(settings: {
  readonly minMarketCap: Decimal;
}): EligibilitySpecification {
  return {
    reason: 'valor_mercado_abaixo_minimo',
    isSatisfiedBy: ({ marketCap }) => isAtLeast(marketCap, settings.minMarketCap),
    evidenceOf: ({ marketCap }) => [
      { label: 'Valor de mercado', value: textOf(marketCap) },
      { label: 'Valor de mercado mínimo', value: settings.minMarketCap.toString() },
    ],
  };
}

const DISTRESS_TERMS = ['RECUPERAÇÃO', 'FALIDA', 'FALÊNCIA', 'LIQUIDAÇÃO'];

/** U9, 03 §1.1: [Adaptação B3] `PARALISADA` e `FASE PRÉ-OPERACIONAL` ficam no universo. */
export function solventIssuerSpecification(settings: {
  readonly excludeJudicialRecovery: boolean;
}): EligibilitySpecification {
  return {
    reason: 'recuperacao_judicial',
    isSatisfiedBy: ({ issuerStatus }) =>
      !settings.excludeJudicialRecovery ||
      !DISTRESS_TERMS.some((term) => issuerStatus?.includes(term)),
    evidenceOf: ({ issuerStatus }) => [
      { label: 'Situação do emissor', value: issuerStatus ?? 'não informada' },
    ],
  };
}

/** U10, 03 §2.2: indicador indefinido. */
export const PositiveTangibleCapitalSpecification: EligibilitySpecification = {
  reason: 'capital_tangivel_nao_positivo',
  isSatisfiedBy: ({ tangibleCapital }) => tangibleCapital?.isPositive() ?? false,
  evidenceOf: ({ tangibleCapital }) => [
    { label: 'Capital tangível', value: textOf(tangibleCapital) },
  ],
};

/** U10, 03 §2.4: indicador indefinido. */
export const PositiveEnterpriseValueSpecification: EligibilitySpecification = {
  reason: 'ev_nao_positivo',
  isSatisfiedBy: ({ enterpriseValue }) => enterpriseValue?.isPositive() ?? false,
  evidenceOf: ({ enterpriseValue }) => [
    { label: 'Valor da empresa', value: textOf(enterpriseValue) },
  ],
};
