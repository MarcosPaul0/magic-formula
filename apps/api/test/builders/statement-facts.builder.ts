import { Decimal, type LocalDate } from '@mf/shared-kernel';

import type { StatementType } from '../../src/modules/market-data/domain/model/financial-statement.aggregate.js';
import type {
  OutstandingShares,
  StatementFacts,
  StatementFigureLine,
  StatementFigureName,
  StatementFigureSource,
} from '../../src/modules/market-data/domain/value-objects/statement-facts.vo.js';
import type {
  StatementPeriodOrder,
  StatementScope,
} from '../../src/modules/market-data/domain/value-objects/statement-line.vo.js';
import { localDate } from './dates.js';

export function decimal(input: string): Decimal {
  const value = Decimal.fromString(input);
  if (!value.ok) throw value.error;
  return value.value;
}

export interface FigureLineOptions {
  readonly figure?: StatementFigureName;
  readonly scope?: StatementScope;
  readonly periodOrder?: StatementPeriodOrder;
  readonly periodStart?: string;
  readonly periodEnd?: string;
  readonly value?: string;
  readonly sources?: readonly StatementFigureSource[];
}

export function aFigureLine(options: FigureLineOptions = {}): StatementFigureLine {
  return {
    figure: options.figure ?? 'ebit',
    scope: options.scope ?? 'CONSOLIDATED',
    periodOrder: options.periodOrder ?? 'LATEST',
    periodStart: localDate(options.periodStart ?? '2026-01-01'),
    periodEnd: localDate(options.periodEnd ?? '2026-06-30'),
    value: decimal(options.value ?? '1000'),
    sources: options.sources ?? [],
  };
}

class StatementFactsBuilder {
  private type: StatementType = 'QUARTERLY';
  private referenceDate: LocalDate = localDate('2026-06-30');
  private version = 1;
  private receivedAt: LocalDate = localDate('2026-07-22');
  private lines: readonly StatementFigureLine[] = [];
  private shares: OutstandingShares | undefined;

  annual(referenceDate: string): this {
    this.type = 'ANNUAL';
    this.referenceDate = localDate(referenceDate);
    return this;
  }

  quarterly(referenceDate: string): this {
    this.type = 'QUARTERLY';
    this.referenceDate = localDate(referenceDate);
    return this;
  }

  withVersion(version: number): this {
    this.version = version;
    return this;
  }

  withReceivedAt(iso: string): this {
    this.receivedAt = localDate(iso);
    return this;
  }

  withLines(...lines: readonly StatementFigureLine[]): this {
    this.lines = lines;
    return this;
  }

  withShares(common: string, preferred: string): this {
    this.shares = {
      commonOutstanding: decimal(common),
      preferredOutstanding: decimal(preferred),
    };
    return this;
  }

  build(): StatementFacts {
    return {
      type: this.type,
      referenceDate: this.referenceDate,
      version: this.version,
      receivedAt: this.receivedAt,
      link: `http://www.rad.cvm.gov.br/${this.referenceDate.toString()}/${String(this.version)}`,
      lines: this.lines,
      shares: this.shares,
    };
  }
}

export function aStatementFacts(): StatementFactsBuilder {
  return new StatementFactsBuilder();
}
