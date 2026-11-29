import type { LocalDate } from '@mf/shared-kernel';

/** O que a comparação lê de uma linha; o `RankedCompany` do snapshot já tem essa forma. */
export interface ComparableCompany {
  readonly cnpj: string;
  readonly ticker: string;
  readonly name: string;
  readonly finalPosition: number;
  readonly isTopRanked: boolean;
}

export interface ComparableSnapshot {
  readonly asOf: LocalDate;
  readonly companies: readonly ComparableCompany[];
}

/** Uma empresa nos dois lados; a posição é indefinida no lado em que ela não está. */
export interface ComparedCompany {
  readonly cnpj: string;
  /** O ticker do snapshot "para" quando a empresa está nele. */
  readonly ticker: string;
  readonly name: string;
  readonly fromPosition: number | undefined;
  readonly toPosition: number | undefined;
}

/** CMP-02: `variation = fromPosition − toPosition`, positiva quando a empresa subiu. */
export interface PositionChange extends ComparedCompany {
  readonly fromPosition: number;
  readonly toPosition: number;
  readonly variation: number;
}

export interface OnlyInSnapshot {
  readonly asOf: LocalDate;
  readonly companies: readonly ComparedCompany[];
}

export interface RankingComparison {
  readonly enteredTopRanked: readonly ComparedCompany[];
  readonly leftTopRanked: readonly ComparedCompany[];
  /** Toda empresa presente nos dois, pela variação absoluta decrescente e depois pelo ticker. */
  readonly movers: readonly PositionChange[];
  readonly onlyInFrom: OnlyInSnapshot;
  readonly onlyInTo: OnlyInSnapshot;
}

type CompaniesByCnpj = ReadonlyMap<string, ComparableCompany>;

function byCnpj(snapshot: ComparableSnapshot): CompaniesByCnpj {
  return new Map(snapshot.companies.map((company) => [company.cnpj, company]));
}

function byTickerCode(left: ComparedCompany, right: ComparedCompany): number {
  if (left.ticker === right.ticker) return 0;
  return left.ticker < right.ticker ? -1 : 1;
}

function comparedOf(
  company: ComparableCompany,
  from: CompaniesByCnpj,
  to: CompaniesByCnpj,
): ComparedCompany {
  const after = to.get(company.cnpj);
  const shown = after ?? company;
  return {
    cnpj: company.cnpj,
    ticker: shown.ticker,
    name: shown.name,
    fromPosition: from.get(company.cnpj)?.finalPosition,
    toPosition: after?.finalPosition,
  };
}

/** Empresas no Top 30 de `side` e fora do Top 30 de `other`, na ordem da posição em `side`. */
function topRankedOnlyIn(
  side: ComparableSnapshot,
  other: CompaniesByCnpj,
): readonly ComparableCompany[] {
  return side.companies.filter(
    (company) => company.isTopRanked && other.get(company.cnpj)?.isTopRanked !== true,
  );
}

function onlyIn(side: ComparableSnapshot, other: CompaniesByCnpj): readonly ComparableCompany[] {
  return side.companies.filter((company) => !other.has(company.cnpj));
}

function moversOf(from: CompaniesByCnpj, to: CompaniesByCnpj): readonly PositionChange[] {
  const changes: PositionChange[] = [];
  for (const after of to.values()) {
    const before = from.get(after.cnpj);
    if (!before) continue;
    changes.push({
      ...comparedOf(after, from, to),
      fromPosition: before.finalPosition,
      toPosition: after.finalPosition,
      variation: before.finalPosition - after.finalPosition,
    });
  }
  return changes.sort(
    (left, right) =>
      Math.abs(right.variation) - Math.abs(left.variation) || byTickerCode(left, right),
  );
}

/** RF-RNK-03 CA2: o que mudou de um snapshot "de" para um snapshot "para". */
export const RankingSnapshotComparator = {
  compare(from: ComparableSnapshot, to: ComparableSnapshot): RankingComparison {
    const fromCompanies = byCnpj(from);
    const toCompanies = byCnpj(to);
    const compared = (company: ComparableCompany) =>
      comparedOf(company, fromCompanies, toCompanies);
    return {
      enteredTopRanked: topRankedOnlyIn(to, fromCompanies).map(compared),
      leftTopRanked: topRankedOnlyIn(from, toCompanies).map(compared),
      movers: moversOf(fromCompanies, toCompanies),
      onlyInFrom: { asOf: from.asOf, companies: onlyIn(from, toCompanies).map(compared) },
      onlyInTo: { asOf: to.asOf, companies: onlyIn(to, fromCompanies).map(compared) },
    };
  },
};
