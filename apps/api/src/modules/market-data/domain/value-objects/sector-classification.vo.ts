import { ValueObject } from '@mf/shared-kernel';

export interface SectorClassificationProps {
  /** Código de 4 letras da B3 (`PETR`), sem a classe. */
  readonly issuerCode: string;
  readonly economicSector: string;
  readonly subsector: string;
  readonly segment: string;
  readonly tradingName: string;
  readonly listingSegment: string | undefined;
}

export class SectorClassification extends ValueObject<SectorClassificationProps> {
  private constructor(props: SectorClassificationProps) {
    super(props);
  }

  static of(props: SectorClassificationProps): SectorClassification {
    return new SectorClassification(props);
  }

  get issuerCode(): string {
    return this.props.issuerCode;
  }

  get economicSector(): string {
    return this.props.economicSector;
  }

  get subsector(): string {
    return this.props.subsector;
  }

  get segment(): string {
    return this.props.segment;
  }

  get tradingName(): string {
    return this.props.tradingName;
  }

  get listingSegment(): string | undefined {
    return this.props.listingSegment;
  }
}
