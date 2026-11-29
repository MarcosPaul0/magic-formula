import type { LocalDate } from '@mf/shared-kernel';

import type {
  FundamentalsProvider,
  FundamentalsQuery,
} from '../../src/modules/screening/application/ports/fundamentals-provider.port.js';
import type { CompanyFacts } from '../../src/modules/screening/domain/value-objects/company-facts.vo.js';

export class FakeFundamentalsProvider implements FundamentalsProvider {
  readonly queries: FundamentalsQuery[] = [];

  constructor(
    public companies: readonly CompanyFacts[] = [],
    public lastSession?: LocalDate,
  ) {}

  fundamentalsAsOf(query: FundamentalsQuery): Promise<readonly CompanyFacts[]> {
    this.queries.push(query);
    return Promise.resolve(this.companies);
  }

  lastSessionAsOf(date: LocalDate): Promise<LocalDate | undefined> {
    const isKnown = this.lastSession && !this.lastSession.isAfter(date);
    return Promise.resolve(isKnown ? this.lastSession : undefined);
  }
}
