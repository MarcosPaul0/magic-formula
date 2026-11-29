import { z } from 'zod';

import { Decimal, LocalDate } from '@mf/shared-kernel';

import { RankedCompany } from '../../domain/model/ranked-company.entity.js';
import { RankingSnapshot } from '../../domain/model/ranking-snapshot.aggregate.js';
import { AlgorithmVersion } from '../../domain/value-objects/algorithm-version.vo.js';
import {
  CALCULATION_STEP_NAMES,
  type CalculationMemory,
  type MemoryAccountUse,
} from '../../domain/value-objects/calculation-memory.vo.js';
import type {
  EbitTermName,
  SourceDocumentFacts,
} from '../../domain/value-objects/company-facts.vo.js';
import type { RankingMarker } from '../../domain/value-objects/ranking-marker.vo.js';
import {
  EXCLUDABLE_SECTORS,
  ScreeningParameters,
} from '../../domain/value-objects/screening-parameters.vo.js';

export interface RankingSnapshotRecord {
  readonly id: string;
  readonly asOf: string;
  readonly algorithmVersion: string;
  readonly contentHash: string;
  readonly parameters: string;
  readonly universeSize: number;
  readonly createdAt: Date;
}

export interface RankedCompanyRecord {
  readonly snapshotId: string;
  readonly finalPosition: number;
  readonly ticker: string;
  readonly cnpj: string;
  readonly name: string;
  readonly sector: string | null;
  readonly returnOnCapital: string;
  readonly earningsYield: string;
  readonly rocPosition: number;
  readonly eyPosition: number;
  readonly combinedRank: number;
  readonly decile: number;
  readonly marketCap: string;
  readonly liquidity: string;
  readonly markers: string;
  readonly isTopRanked: boolean;
  readonly memory: string;
}

export interface RankingSnapshotRecords {
  readonly snapshot: RankingSnapshotRecord;
  readonly companies: readonly RankedCompanyRecord[];
}

const EBIT_TERMS = [
  'ebitYtd',
  'ebitAnnual',
  'ebitPreviousYtd',
] as const satisfies readonly EbitTermName[];

const ACCOUNT_USES = [
  ...EBIT_TERMS,
  'currentAssets',
  'cash',
  'financialInvestments',
  'currentLiabilities',
  'currentLoans',
  'nonCurrentLoans',
  'fixedAssets',
  'equity',
  'minorityInterest',
  'leaseLiabilities',
] as const satisfies readonly MemoryAccountUse[];

const RANKING_MARKERS = [
  'resultado_recente',
  'preco_estimado',
  'quantidade_acoes_inferida',
  'quantidade_acoes_suspeita',
  'versao_vigente_sem_linhas',
  'setor_indefinido',
  'ebit_negativo',
] as const satisfies readonly RankingMarker[];

/** O banco é só nosso: valor inválido é dado corrompido, e não erro esperado. */
function storedDecimal(value: string): Decimal {
  const decimal = Decimal.fromString(value);
  if (!decimal.ok) throw decimal.error;
  return decimal.value;
}

function storedDate(value: string): LocalDate {
  const date = LocalDate.parse(value);
  if (!date.ok) throw date.error;
  return date.value;
}

const decimalText = z.string().transform(storedDecimal);
const dateText = z.string().transform(storedDate);
const position = z.number().int();
/** `null` no JSON: a chave fica presente mesmo sem pregão. */
const optionalDateText = z
  .string()
  .nullable()
  .transform((value) => (value === null ? undefined : storedDate(value)));

const ParametersJson = z.object({
  minDailyLiquidity: decimalText,
  liquidityWindowSessions: z.number(),
  minMarketCap: decimalText,
  maxStatementAgeDays: z.number(),
  recentResultsDays: z.number(),
  blockRecentResults: z.boolean(),
  floorNegativeWorkingCapital: z.boolean(),
  includeLeasesInDebt: z.boolean(),
  includeMinorityInterestInEv: z.boolean(),
  maxSessionsWithoutTrade: z.number(),
  excludeJudicialRecovery: z.boolean(),
  excludedSectors: z.array(z.enum(EXCLUDABLE_SECTORS)),
});

const DocumentJson = z.object({
  type: z.enum(['QUARTERLY', 'ANNUAL']),
  referenceDate: dateText,
  version: z.number().int(),
  receivedAt: dateText,
  link: z.string(),
});

const PositionsJson = z.object({
  rocPosition: position,
  eyPosition: position,
  combinedRank: position,
  finalPosition: position,
  decile: position,
});

const MemoryJson = z.object({
  accounts: z.array(
    z.object({
      usedFor: z.enum(ACCOUNT_USES),
      accountCode: z.string(),
      description: z.string(),
      value: decimalText,
      document: DocumentJson,
    }),
  ),
  prices: z.array(
    z.object({
      ticker: z.string(),
      shareClass: z.enum(['ON', 'PN']),
      price: decimalText,
      tradeDate: optionalDateText,
      outstandingShares: decimalText,
    }),
  ),
  ebitTerms: z.array(
    z.object({ term: z.enum(EBIT_TERMS), value: decimalText, document: DocumentJson }),
  ),
  steps: z.array(
    z.object({ name: z.enum(CALCULATION_STEP_NAMES), formula: z.string(), value: decimalText }),
  ),
  positions: PositionsJson,
});

const MarkersJson = z.array(z.enum(RANKING_MARKERS));

function parametersJson(parameters: ScreeningParameters): string {
  return JSON.stringify({
    minDailyLiquidity: parameters.minDailyLiquidity.toString(),
    liquidityWindowSessions: parameters.liquidityWindowSessions,
    minMarketCap: parameters.minMarketCap.toString(),
    maxStatementAgeDays: parameters.maxStatementAgeDays,
    recentResultsDays: parameters.recentResultsDays,
    blockRecentResults: parameters.blockRecentResults,
    floorNegativeWorkingCapital: parameters.floorNegativeWorkingCapital,
    includeLeasesInDebt: parameters.includeLeasesInDebt,
    includeMinorityInterestInEv: parameters.includeMinorityInterestInEv,
    maxSessionsWithoutTrade: parameters.maxSessionsWithoutTrade,
    excludeJudicialRecovery: parameters.excludeJudicialRecovery,
    excludedSectors: parameters.excludedSectors,
  });
}

function documentJson(document: SourceDocumentFacts): Record<string, unknown> {
  return {
    type: document.type,
    referenceDate: document.referenceDate.toString(),
    version: document.version,
    receivedAt: document.receivedAt.toString(),
    link: document.link,
  };
}

function memoryJson(memory: CalculationMemory): string {
  return JSON.stringify({
    accounts: memory.accounts.map((account) => ({
      usedFor: account.usedFor,
      accountCode: account.accountCode,
      description: account.description,
      value: account.value.toString(),
      document: documentJson(account.document),
    })),
    prices: memory.prices.map((price) => ({
      ticker: price.ticker,
      shareClass: price.shareClass,
      price: price.price.toString(),
      tradeDate: price.tradeDate?.toString() ?? null,
      outstandingShares: price.outstandingShares.toString(),
    })),
    ebitTerms: memory.ebitTerms.map((term) => ({
      term: term.term,
      value: term.value.toString(),
      document: documentJson(term.document),
    })),
    steps: memory.steps.map((step) => ({
      name: step.name,
      formula: step.formula,
      value: step.value.toString(),
    })),
    positions: memory.positions,
  });
}

function storedParameters(json: string): ScreeningParameters {
  const parameters = ScreeningParameters.create(ParametersJson.parse(JSON.parse(json)));
  if (!parameters.ok) throw parameters.error;
  return parameters.value;
}

function storedVersion(value: string): AlgorithmVersion {
  const version = AlgorithmVersion.create(value);
  if (!version.ok) throw version.error;
  return version.value;
}

function companyRecord(snapshotId: string, company: RankedCompany): RankedCompanyRecord {
  return {
    snapshotId,
    ...company.positions,
    ticker: company.ticker,
    cnpj: company.cnpj,
    name: company.name,
    sector: company.sector ?? null,
    returnOnCapital: company.returnOnCapital.toString(),
    earningsYield: company.earningsYield.toString(),
    marketCap: company.marketCap.toString(),
    liquidity: company.liquidity.toString(),
    markers: JSON.stringify(company.markers),
    isTopRanked: company.isTopRanked,
    memory: memoryJson(company.memory),
  };
}

function storedCompany(row: RankedCompanyRecord): RankedCompany {
  return RankedCompany.of({
    ticker: row.ticker,
    cnpj: row.cnpj,
    name: row.name,
    sector: row.sector ?? undefined,
    returnOnCapital: storedDecimal(row.returnOnCapital),
    earningsYield: storedDecimal(row.earningsYield),
    positions: {
      rocPosition: row.rocPosition,
      eyPosition: row.eyPosition,
      combinedRank: row.combinedRank,
      finalPosition: row.finalPosition,
      decile: row.decile,
    },
    marketCap: storedDecimal(row.marketCap),
    liquidity: storedDecimal(row.liquidity),
    markers: MarkersJson.parse(JSON.parse(row.markers)),
    isTopRanked: row.isTopRanked,
    memory: MemoryJson.parse(JSON.parse(row.memory)),
  });
}

/** Snapshot ⇄ linhas; parâmetros, marcações e memória em JSON com decimais em `string`. */
export const RankingSnapshotMapper = {
  toPersistence(snapshot: RankingSnapshot): RankingSnapshotRecords {
    return {
      snapshot: {
        id: snapshot.id,
        asOf: snapshot.asOf.toString(),
        algorithmVersion: snapshot.algorithmVersion.value,
        contentHash: snapshot.contentHash,
        parameters: parametersJson(snapshot.parameters),
        universeSize: snapshot.universeSize,
        createdAt: snapshot.createdAt,
      },
      companies: snapshot.companies.map((company) => companyRecord(snapshot.id, company)),
    };
  },

  companyToDomain: storedCompany,

  /** As linhas voltam na ordem da posição final, como o agregado exige. */
  toDomain(
    snapshot: RankingSnapshotRecord,
    companies: readonly RankedCompanyRecord[],
  ): RankingSnapshot {
    return RankingSnapshot.restore({
      id: snapshot.id,
      asOf: storedDate(snapshot.asOf),
      parameters: storedParameters(snapshot.parameters),
      algorithmVersion: storedVersion(snapshot.algorithmVersion),
      contentHash: snapshot.contentHash,
      createdAt: snapshot.createdAt,
      companies: [...companies]
        .sort((left, right) => left.finalPosition - right.finalPosition)
        .map(storedCompany),
    });
  },
};
