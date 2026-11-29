import { AggregateRoot, err, type LocalDate, ok, type Result } from '@mf/shared-kernel';

import { InvalidRankingSnapshotError } from '../errors/invalid-ranking-snapshot.error.js';
import { RankingCalculated } from '../events/ranking-calculated.event.js';
import type { AlgorithmVersion } from '../value-objects/algorithm-version.vo.js';
import type { ScreeningParameters } from '../value-objects/screening-parameters.vo.js';
import type { RankedCompany } from './ranked-company.entity.js';

/** O que entra no hash de conteúdo (RNF-PRE-02): sem `id` nem `createdAt`. */
export interface RankingSnapshotContent {
  readonly asOf: LocalDate;
  readonly parameters: ScreeningParameters;
  readonly algorithmVersion: AlgorithmVersion;
  /** Na ordem da posição final. */
  readonly companies: readonly RankedCompany[];
}

export interface RankingSnapshotProps extends RankingSnapshotContent {
  readonly id: string;
  readonly contentHash: string;
  readonly createdAt: Date;
}

function invariantViolation(
  companies: readonly RankedCompany[],
): InvalidRankingSnapshotError | undefined {
  const misplaced = companies.findIndex((company, index) => company.finalPosition !== index + 1);
  if (misplaced >= 0) {
    return new InvalidRankingSnapshotError(
      `a linha ${String(misplaced + 1)} tem a posição final ` +
        `${String(companies[misplaced]?.finalPosition)}; as posições devem ser 1..n`,
    );
  }
  const tickers = new Set(companies.map((company) => company.ticker));
  if (tickers.size !== companies.length) {
    return new InvalidRankingSnapshotError('um ticker aparece em mais de uma linha');
  }
  return undefined;
}

/** RF-RNK-03: ranking de uma data-base, imutável depois de criado; não há método que o altere. */
export class RankingSnapshot extends AggregateRoot<string> {
  private readonly props: RankingSnapshotProps;

  private constructor(props: RankingSnapshotProps) {
    super(props.id);
    this.props = { ...props, companies: Object.freeze([...props.companies]) };
  }

  static create(props: RankingSnapshotProps): Result<RankingSnapshot, InvalidRankingSnapshotError> {
    const violation = invariantViolation(props.companies);
    if (violation) return err(violation);
    const snapshot = new RankingSnapshot(props);
    snapshot.addEvent(
      new RankingCalculated(props.id, props.asOf.toString(), props.companies.length),
    );
    return ok(snapshot);
  }

  static restore(props: RankingSnapshotProps): RankingSnapshot {
    return new RankingSnapshot(props);
  }

  get asOf(): LocalDate {
    return this.props.asOf;
  }

  get parameters(): ScreeningParameters {
    return this.props.parameters;
  }

  get algorithmVersion(): AlgorithmVersion {
    return this.props.algorithmVersion;
  }

  get contentHash(): string {
    return this.props.contentHash;
  }

  /** Cópia: `Date` é mutável, e o snapshot não. */
  get createdAt(): Date {
    return new Date(this.props.createdAt.getTime());
  }

  get companies(): readonly RankedCompany[] {
    return this.props.companies;
  }

  get universeSize(): number {
    return this.props.companies.length;
  }
}
