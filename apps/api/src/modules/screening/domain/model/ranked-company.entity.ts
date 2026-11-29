import { type Decimal, Entity } from '@mf/shared-kernel';

import type { CalculationMemory } from '../value-objects/calculation-memory.vo.js';
import type { RankingMarker, RankPositions } from '../value-objects/ranking-marker.vo.js';

/** SNP-02: o que cada linha do snapshot guarda. */
export interface RankedCompanyProps {
  readonly ticker: string;
  readonly cnpj: string;
  readonly name: string;
  readonly sector: string | undefined;
  readonly returnOnCapital: Decimal;
  readonly earningsYield: Decimal;
  readonly positions: RankPositions;
  readonly marketCap: Decimal;
  readonly liquidity: Decimal;
  readonly markers: readonly RankingMarker[];
  readonly isTopRanked: boolean;
  readonly memory: CalculationMemory;
}

/** Linha do `RankingSnapshot`, identificada pelo ticker dentro dele; só leitura (SNP-07). */
export class RankedCompany extends Entity<string> {
  private constructor(private readonly props: RankedCompanyProps) {
    super(props.ticker);
  }

  static of(props: RankedCompanyProps): RankedCompany {
    return new RankedCompany({ ...props, markers: Object.freeze([...props.markers]) });
  }

  get ticker(): string {
    return this.props.ticker;
  }

  get cnpj(): string {
    return this.props.cnpj;
  }

  get name(): string {
    return this.props.name;
  }

  get sector(): string | undefined {
    return this.props.sector;
  }

  get returnOnCapital(): Decimal {
    return this.props.returnOnCapital;
  }

  get earningsYield(): Decimal {
    return this.props.earningsYield;
  }

  get positions(): RankPositions {
    return this.props.positions;
  }

  get finalPosition(): number {
    return this.props.positions.finalPosition;
  }

  get marketCap(): Decimal {
    return this.props.marketCap;
  }

  get liquidity(): Decimal {
    return this.props.liquidity;
  }

  get markers(): readonly RankingMarker[] {
    return this.props.markers;
  }

  get isTopRanked(): boolean {
    return this.props.isTopRanked;
  }

  get memory(): CalculationMemory {
    return this.props.memory;
  }
}
