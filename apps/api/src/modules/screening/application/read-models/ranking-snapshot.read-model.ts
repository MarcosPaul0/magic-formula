import type { RankedCompany } from '../../domain/model/ranked-company.entity.js';
import type { RankingSnapshot } from '../../domain/model/ranking-snapshot.aggregate.js';
import type {
  CalculationMemory,
  CalculationStepName,
  MemoryAccountUse,
} from '../../domain/value-objects/calculation-memory.vo.js';
import type {
  EbitTermName,
  SourceDocumentFacts,
  StatementDocumentType,
} from '../../domain/value-objects/company-facts.vo.js';
import type { RankingMarker } from '../../domain/value-objects/ranking-marker.vo.js';
import {
  type ScreeningParametersReadModel,
  toScreeningParametersReadModel,
} from './screening-parameters.read-model.js';

/** Decimais em `string`, sem arredondar; datas `AAAA-MM-DD`; instantes em ISO 8601 UTC. */
export interface RankingSnapshotSummaryReadModel {
  readonly id: string;
  readonly asOf: string;
  readonly createdAt: string;
  readonly algorithmVersion: string;
  readonly universeSize: number;
}

export interface SourceDocumentReadModel {
  readonly type: StatementDocumentType;
  readonly referenceDate: string;
  readonly version: number;
  readonly receivedAt: string;
  readonly link: string;
}

/** DET-01. `usedFor === 'fixedAssets'` dá o imobilizado da exportação (EXP-03). */
export interface MemoryAccountReadModel {
  readonly usedFor: MemoryAccountUse;
  readonly accountCode: string;
  readonly description: string;
  readonly value: string;
  readonly document: SourceDocumentReadModel;
}

/** DET-02. */
export interface MarketCapPriceReadModel {
  readonly ticker: string;
  readonly shareClass: 'ON' | 'PN';
  readonly price: string;
  readonly tradeDate: string | undefined;
  readonly outstandingShares: string;
}

export interface MemoryEbitTermReadModel {
  readonly term: EbitTermName;
  readonly value: string;
  readonly document: SourceDocumentReadModel;
}

/** DET-03. */
export interface CalculationStepReadModel {
  readonly name: CalculationStepName;
  readonly formula: string;
  readonly value: string;
}

/** DET-04. */
export interface RankPositionsReadModel {
  readonly rocPosition: number;
  readonly eyPosition: number;
  readonly combinedRank: number;
  readonly finalPosition: number;
  readonly decile: number;
}

/** RF-IND-05: a memória gravada no snapshot. */
export interface CalculationMemoryReadModel {
  readonly accounts: readonly MemoryAccountReadModel[];
  readonly prices: readonly MarketCapPriceReadModel[];
  readonly ebitTerms: readonly MemoryEbitTermReadModel[];
  readonly steps: readonly CalculationStepReadModel[];
  readonly positions: RankPositionsReadModel;
}

/** SNP-02: uma linha do snapshot. */
export interface RankedCompanyReadModel extends RankPositionsReadModel {
  readonly ticker: string;
  readonly cnpj: string;
  readonly name: string;
  readonly sector: string | undefined;
  readonly returnOnCapital: string;
  readonly earningsYield: string;
  readonly marketCap: string;
  readonly liquidity: string;
  readonly markers: readonly RankingMarker[];
  readonly isTopRanked: boolean;
  readonly memory: CalculationMemoryReadModel;
}

export interface RankingSnapshotReadModel extends RankingSnapshotSummaryReadModel {
  readonly contentHash: string;
  readonly parameters: ScreeningParametersReadModel;
  /** Na ordem da posição final. */
  readonly companies: readonly RankedCompanyReadModel[];
}

/** DET-05: a linha de uma empresa e o snapshot de onde ela veio. */
export interface CompanyCalculationReadModel {
  readonly snapshot: RankingSnapshotSummaryReadModel;
  readonly company: RankedCompanyReadModel;
}

/** HIS-01, HIS-02: uma linha por snapshot; `isRanked` falso é "Fora do ranking" na tela. */
export interface PositionHistoryEntryReadModel {
  readonly snapshotId: string;
  readonly asOf: string;
  readonly createdAt: string;
  readonly isRanked: boolean;
  readonly finalPosition: number | undefined;
  readonly decile: number | undefined;
  readonly isTopRanked: boolean;
}

function documentOf(document: SourceDocumentFacts): SourceDocumentReadModel {
  return {
    type: document.type,
    referenceDate: document.referenceDate.toString(),
    version: document.version,
    receivedAt: document.receivedAt.toString(),
    link: document.link,
  };
}

function memoryOf(memory: CalculationMemory): CalculationMemoryReadModel {
  return {
    accounts: memory.accounts.map((account) => ({
      usedFor: account.usedFor,
      accountCode: account.accountCode,
      description: account.description,
      value: account.value.toString(),
      document: documentOf(account.document),
    })),
    prices: memory.prices.map((price) => ({
      ticker: price.ticker,
      shareClass: price.shareClass,
      price: price.price.toString(),
      tradeDate: price.tradeDate?.toString(),
      outstandingShares: price.outstandingShares.toString(),
    })),
    ebitTerms: memory.ebitTerms.map((term) => ({
      term: term.term,
      value: term.value.toString(),
      document: documentOf(term.document),
    })),
    steps: memory.steps.map((step) => ({
      name: step.name,
      formula: step.formula,
      value: step.value.toString(),
    })),
    positions: { ...memory.positions },
  };
}

export function toRankedCompanyReadModel(company: RankedCompany): RankedCompanyReadModel {
  return {
    ...company.positions,
    ticker: company.ticker,
    cnpj: company.cnpj,
    name: company.name,
    sector: company.sector,
    returnOnCapital: company.returnOnCapital.toString(),
    earningsYield: company.earningsYield.toString(),
    marketCap: company.marketCap.toString(),
    liquidity: company.liquidity.toString(),
    markers: company.markers,
    isTopRanked: company.isTopRanked,
    memory: memoryOf(company.memory),
  };
}

export function toRankingSnapshotSummaryReadModel(
  snapshot: RankingSnapshot,
): RankingSnapshotSummaryReadModel {
  return {
    id: snapshot.id,
    asOf: snapshot.asOf.toString(),
    createdAt: snapshot.createdAt.toISOString(),
    algorithmVersion: snapshot.algorithmVersion.value,
    universeSize: snapshot.universeSize,
  };
}

export function toRankingSnapshotReadModel(snapshot: RankingSnapshot): RankingSnapshotReadModel {
  return {
    ...toRankingSnapshotSummaryReadModel(snapshot),
    contentHash: snapshot.contentHash,
    parameters: toScreeningParametersReadModel(snapshot.parameters),
    companies: snapshot.companies.map(toRankedCompanyReadModel),
  };
}
