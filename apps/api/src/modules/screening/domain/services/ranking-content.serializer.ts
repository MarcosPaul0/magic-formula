import { Decimal, LocalDate } from '@mf/shared-kernel';

import type { RankedCompany } from '../model/ranked-company.entity.js';
import type { RankingSnapshotContent } from '../model/ranking-snapshot.aggregate.js';
import {
  type ScreeningParameterName,
  ScreeningParameters,
} from '../value-objects/screening-parameters.vo.js';

type Canonical = string | number | boolean | null | readonly Canonical[] | CanonicalRecord;
interface CanonicalRecord {
  readonly [key: string]: Canonical;
}

const PARAMETER_NAMES = Object.keys(ScreeningParameters.DESCRIPTIONS).filter(
  (name): name is ScreeningParameterName => name in ScreeningParameters.DESCRIPTIONS,
);

/** Decimais e datas viram texto exato; `undefined` vira `null`; chaves em ordem alfabética. */
function canonicalOf(value: unknown): Canonical {
  if (value === undefined || value === null) return null;
  if (value instanceof Decimal || value instanceof LocalDate) return value.toString();
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) return value.map(canonicalOf);
  if (typeof value === 'object') return canonicalRecordOf(Object.entries(value));
  throw new TypeError(`Valor sem forma canônica no snapshot: ${typeof value}`);
}

function canonicalRecordOf(entries: readonly (readonly [string, unknown])[]): CanonicalRecord {
  const sorted = [...entries].sort(([left], [right]) => (left < right ? -1 : 1));
  return Object.fromEntries(sorted.map(([key, value]) => [key, canonicalOf(value)]));
}

function parametersOf(parameters: ScreeningParameters): CanonicalRecord {
  return canonicalRecordOf(PARAMETER_NAMES.map((name) => [name, parameters[name]]));
}

function companyOf(company: RankedCompany): CanonicalRecord {
  return canonicalRecordOf(
    Object.entries({
      ticker: company.ticker,
      cnpj: company.cnpj,
      name: company.name,
      sector: company.sector,
      returnOnCapital: company.returnOnCapital,
      earningsYield: company.earningsYield,
      positions: company.positions,
      marketCap: company.marketCap,
      liquidity: company.liquidity,
      markers: company.markers,
      isTopRanked: company.isTopRanked,
      memory: company.memory,
    }),
  );
}

/**
 * RNF-PRE-02: forma canônica do conteúdo do snapshot, base do hash de conteúdo.
 * Fica sem `id` e `createdAt`, que mudam a cada execução; a ordem das linhas é a posição final.
 */
export const RankingContentSerializer = {
  serialize(content: RankingSnapshotContent): string {
    return JSON.stringify(
      canonicalRecordOf([
        ['asOf', content.asOf],
        ['parameters', parametersOf(content.parameters)],
        ['algorithmVersion', content.algorithmVersion.value],
        ['companies', content.companies.map(companyOf)],
      ]),
    );
  },
};
