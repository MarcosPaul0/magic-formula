import type { LocalDate } from '@mf/shared-kernel';

import type { ExcludableSector } from '../../value-objects/screening-parameters.vo.js';
import { isEligibleShareTicker, type TickerFacts } from '../../value-objects/ticker-facts.vo.js';
import type { UniverseCandidate } from '../../value-objects/universe-candidate.vo.js';
import type { EligibilitySpecification } from './eligibility.specification.js';

const ACTIVE_STATUS = 'ATIVO';
const STOCK_EXCHANGE_MARKET = 'BOLSA';
const BDR_SPECIFICATION_PREFIX = 'DR';
const NO_SECTOR = 'não informado';

/** AD-009 [Adaptação B3]: o cadastro traz `TP_MERC` vazio ou de balcão para empresas listadas. */
export function hasStockExchangeEvidence(candidate: UniverseCandidate): boolean {
  return (
    candidate.market === STOCK_EXCHANGE_MARKET || candidate.tickers.some(isEligibleShareTicker)
  );
}

/** U1, 03 §1.1: livro p. 51; AD-009 aceita o FCA como prova de listagem. */
export const ListedCompanySpecification: EligibilitySpecification = {
  reason: 'nao_listada',
  isSatisfiedBy: (candidate) =>
    candidate.status === ACTIVE_STATUS && hasStockExchangeEvidence(candidate),
  evidenceOf: (candidate) => [{ label: 'Situação na CVM', value: candidate.status }],
};

/** U2, 03 §1.1: livro p. 51. */
export const ShareTickerSpecification: EligibilitySpecification = {
  reason: 'sem_ticker_acao',
  isSatisfiedBy: (candidate) => candidate.tickers.some(isEligibleShareTicker),
  evidenceOf: (candidate) => [
    {
      label: 'Tickers no cadastro',
      value: candidate.tickers.map(({ ticker }) => ticker).join(', ') || 'nenhum',
    },
  ],
};

function isBdr(ticker: TickerFacts): boolean {
  return (
    (ticker.shareClass === 'BDR' && ticker.isActive) ||
    (ticker.specification?.startsWith(BDR_SPECIFICATION_PREFIX) ?? false)
  );
}

/** U3, 03 §1.1: livro p. 105, nota 47. */
export const NotForeignSpecification: EligibilitySpecification = {
  reason: 'estrangeira_bdr',
  isSatisfiedBy: (candidate) => !candidate.tickers.some(isBdr),
  evidenceOf: (candidate) => [
    {
      label: 'Tickers de BDR',
      value: candidate.tickers
        .filter(isBdr)
        .map(({ ticker }) => ticker)
        .join(', '),
    },
  ],
};

function isExcludedAs(candidate: UniverseCandidate, group: ExcludableSector): boolean {
  return candidate.sectorExclusion.kind === 'excluded' && candidate.sectorExclusion.group === group;
}

function sectorEvidence(candidate: UniverseCandidate) {
  return [{ label: 'Setor', value: candidate.sector ?? NO_SECTOR }];
}

/** U4, 03 §1.2: livro p. 105, nota 48. */
export const NotFinancialSectorSpecification: EligibilitySpecification = {
  reason: 'setor_financeiro',
  isSatisfiedBy: (candidate) => !isExcludedAs(candidate, 'FINANCIAL'),
  evidenceOf: sectorEvidence,
};

/** U4, 03 §1.2: livro p. 105, nota 48. */
export const NotUtilitySectorSpecification: EligibilitySpecification = {
  reason: 'setor_utilidade_publica',
  isSatisfiedBy: (candidate) => !isExcludedAs(candidate, 'UTILITIES'),
  evidenceOf: sectorEvidence,
};

/** U5, 03 §1.1: nota 48. A referência exatamente no limite ainda vale, porque a regra é `≥`. */
export function currentStatementSpecification(settings: {
  readonly asOf: LocalDate;
  readonly maxStatementAgeDays: number;
}): EligibilitySpecification {
  const oldestAccepted = settings.asOf.plusDays(-settings.maxStatementAgeDays);
  return {
    reason: 'dados_desatualizados',
    isSatisfiedBy: ({ statementReferenceDate }) =>
      statementReferenceDate !== undefined && !statementReferenceDate.isBefore(oldestAccepted),
    evidenceOf: ({ statementReferenceDate }) => [
      {
        label: 'Data de referência da demonstração',
        value: statementReferenceDate?.toString() ?? 'nenhuma',
      },
      { label: 'Idade máxima (dias)', value: String(settings.maxStatementAgeDays) },
    ],
  };
}
