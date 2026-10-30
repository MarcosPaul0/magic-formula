import { type Decimal, ValueObject } from '@mf/shared-kernel';

export interface ShareCountProps {
  readonly commonPaidIn: Decimal;
  readonly preferredPaidIn: Decimal;
  readonly commonTreasury: Decimal;
  readonly preferredTreasury: Decimal;
}

/** STM-09: quantidade de ações por versão do documento. */
export class ShareCount extends ValueObject<ShareCountProps> {
  private constructor(props: ShareCountProps) {
    super(props);
  }

  static of(props: ShareCountProps): ShareCount {
    return new ShareCount(props);
  }

  get commonPaidIn(): Decimal {
    return this.props.commonPaidIn;
  }

  get preferredPaidIn(): Decimal {
    return this.props.preferredPaidIn;
  }

  get commonTreasury(): Decimal {
    return this.props.commonTreasury;
  }

  get preferredTreasury(): Decimal {
    return this.props.preferredTreasury;
  }
}
