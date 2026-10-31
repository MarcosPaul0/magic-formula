import { Decimal } from '@mf/shared-kernel';

const JUMP_FACTOR = Decimal.fromInteger(3);

export interface ShareCountJumpInput {
  readonly reportedShares: Decimal;
  readonly previousShares: Decimal;
}

/** AD-010 [Adaptação B3]: só marca; pode ser erro de digitação ou evento societário real. */
export const ShareCountJumpPolicy = {
  isSuspect({ reportedShares, previousShares }: ShareCountJumpInput): boolean {
    if (!previousShares.isPositive()) return false;
    return (
      reportedShares.compareTo(previousShares.times(JUMP_FACTOR)) >= 0 ||
      reportedShares.times(JUMP_FACTOR).compareTo(previousShares) <= 0
    );
  },
};
