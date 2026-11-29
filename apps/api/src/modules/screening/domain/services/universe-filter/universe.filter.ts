import type { LocalDate } from '@mf/shared-kernel';

import { EXCLUSION_REASON_TEXTS } from '../../value-objects/exclusion-reason.vo.js';
import type { ScreeningParameters } from '../../value-objects/screening-parameters.vo.js';
import type { UniverseCandidate } from '../../value-objects/universe-candidate.vo.js';
import type {
  EligibleCompany,
  ExcludedCompany,
  UniverseListing,
} from '../../value-objects/universe-listing.vo.js';
import type { EligibilitySpecification } from './eligibility.specification.js';
import {
  CompleteDataSpecification,
  liquiditySpecification,
  marketCapSpecification,
  PositiveEnterpriseValueSpecification,
  PositiveTangibleCapitalSpecification,
  solventIssuerSpecification,
} from './financial-eligibility.specification.js';
import {
  currentStatementSpecification,
  hasStockExchangeEvidence,
  ListedCompanySpecification,
  NotFinancialSectorSpecification,
  NotForeignSpecification,
  NotUtilitySectorSpecification,
  ShareTickerSpecification,
} from './registry-eligibility.specification.js';

export interface UniverseFilterSettings {
  readonly parameters: ScreeningParameters;
  readonly asOf: LocalDate;
}

/** 03 §1.1: a ordem U1→U10 é normativa, porque só o primeiro motivo fica registrado. */
function specificationsInOrder({
  parameters,
  asOf,
}: UniverseFilterSettings): readonly EligibilitySpecification[] {
  return [
    ListedCompanySpecification,
    ShareTickerSpecification,
    NotForeignSpecification,
    NotFinancialSectorSpecification,
    NotUtilitySectorSpecification,
    currentStatementSpecification({
      asOf,
      maxStatementAgeDays: parameters.maxStatementAgeDays,
    }),
    CompleteDataSpecification,
    liquiditySpecification(parameters),
    marketCapSpecification(parameters),
    solventIssuerSpecification(parameters),
    PositiveTangibleCapitalSpecification,
    PositiveEnterpriseValueSpecification,
  ];
}

/** Os filtros garantem o valor; faltar aqui é bug de quem montou o candidato. */
function required<T>(value: T | undefined, name: string, cnpj: string): T {
  if (value === undefined) throw new Error(`Empresa elegível ${cnpj} sem ${name}`);
  return value;
}

function toEligible(candidate: UniverseCandidate): EligibleCompany {
  const { cnpj } = candidate;
  return {
    cnpj,
    name: candidate.name,
    ticker: required(candidate.representativeTicker, 'representativeTicker', cnpj),
    sector: candidate.sector,
    netWorkingCapital: required(candidate.netWorkingCapital, 'netWorkingCapital', cnpj),
    tangibleCapital: required(candidate.tangibleCapital, 'tangibleCapital', cnpj),
    netDebt: required(candidate.netDebt, 'netDebt', cnpj),
    enterpriseValue: required(candidate.enterpriseValue, 'enterpriseValue', cnpj),
    ebitTtm: required(candidate.ebitTtm, 'ebitTtm', cnpj),
    marketCap: required(candidate.marketCap, 'marketCap', cnpj),
    liquidity: required(candidate.liquidity, 'liquidity', cnpj),
    returnOnCapital: required(candidate.returnOnCapital, 'returnOnCapital', cnpj),
    earningsYield: required(candidate.earningsYield, 'earningsYield', cnpj),
    markers: candidate.markers,
    isPurchaseBlocked: candidate.isPurchaseBlocked,
    daysSinceResults: required(candidate.daysSinceResults, 'daysSinceResults', cnpj),
    provenance: required(candidate.provenance, 'provenance', cnpj),
  };
}

function toExcluded(
  candidate: UniverseCandidate,
  specification: EligibilitySpecification,
): ExcludedCompany {
  return {
    cnpj: candidate.cnpj,
    name: candidate.name,
    ticker: candidate.representativeTicker,
    reason: specification.reason,
    reasonText: EXCLUSION_REASON_TEXTS[specification.reason],
    evidence: specification.evidenceOf(candidate),
  };
}

function byCode(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

/** Sem ranking na E2, a ordem alfabética não sugere recomendação; o CNPJ desempata (PIT-07). */
function byTicker(left: EligibleCompany, right: EligibleCompany): number {
  return byCode(left.ticker, right.ticker) || byCode(left.cnpj, right.cnpj);
}

function byName(left: ExcludedCompany, right: ExcludedCompany): number {
  return left.name.localeCompare(right.name, 'pt-BR') || byCode(left.cnpj, right.cnpj);
}

/** RF-UNI-01: cada CNPJ sai uma única vez, como elegível ou com o primeiro motivo. */
export const UniverseFilter = {
  apply(
    candidates: readonly UniverseCandidate[],
    settings: UniverseFilterSettings,
  ): UniverseListing {
    const specifications = specificationsInOrder(settings);
    // UNI-24: sem prova de bolsa, a empresa não é do universo e não conta como excluída.
    const uniqueCandidates = new Map(
      candidates.filter(hasStockExchangeEvidence).map((candidate) => [candidate.cnpj, candidate]),
    );
    const eligible: EligibleCompany[] = [];
    const excluded: ExcludedCompany[] = [];
    for (const candidate of uniqueCandidates.values()) {
      const failed = specifications.find((rule) => !rule.isSatisfiedBy(candidate));
      if (failed) excluded.push(toExcluded(candidate, failed));
      else eligible.push(toEligible(candidate));
    }
    return { eligible: eligible.sort(byTicker), excluded: excluded.sort(byName) };
  },
};
