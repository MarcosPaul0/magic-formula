import { AggregateRoot, type Cnpj, err, type LocalDate, ok, type Result } from '@mf/shared-kernel';

import { InvalidStatementVersionError } from '../errors/invalid-statement-version.error.js';
import type { ShareCount } from '../value-objects/share-count.vo.js';
import type { StatementLine } from '../value-objects/statement-line.vo.js';

export type StatementType = 'QUARTERLY' | 'ANNUAL';

export interface FinancialStatementProps {
  readonly cnpj: Cnpj;
  readonly referenceDate: LocalDate;
  readonly version: number;
  readonly type: StatementType;
  /** RNF-PRE-03: `DT_RECEB`, que sustenta o ranking point-in-time. */
  readonly receivedAt: LocalDate;
  readonly link: string;
  readonly cvmCode: string;
  /** Vazio em versões antigas: a CVM publica as linhas só da maior versão. */
  readonly lines: readonly StatementLine[];
  readonly shareCount: ShareCount | undefined;
}

export class FinancialStatement extends AggregateRoot<string> {
  private constructor(
    private readonly props: FinancialStatementProps,
    private current: boolean,
  ) {
    super(
      [props.cnpj.value, props.referenceDate.toString(), String(props.version), props.type].join(
        '|',
      ),
    );
  }

  /** Nasce não vigente: quem decide a versão vigente é a `StatementVersionPolicy`. */
  static create(
    props: FinancialStatementProps,
  ): Result<FinancialStatement, InvalidStatementVersionError> {
    if (!Number.isInteger(props.version) || props.version < 1) {
      return err(new InvalidStatementVersionError(props.version));
    }
    return ok(new FinancialStatement(props, false));
  }

  static restore(props: FinancialStatementProps, isCurrent: boolean): FinancialStatement {
    return new FinancialStatement(props, isCurrent);
  }

  markAsCurrent(): void {
    this.current = true;
  }

  markAsSuperseded(): void {
    this.current = false;
  }

  get isCurrent(): boolean {
    return this.current;
  }

  get cnpj(): Cnpj {
    return this.props.cnpj;
  }

  get referenceDate(): LocalDate {
    return this.props.referenceDate;
  }

  get version(): number {
    return this.props.version;
  }

  get type(): StatementType {
    return this.props.type;
  }

  get receivedAt(): LocalDate {
    return this.props.receivedAt;
  }

  get link(): string {
    return this.props.link;
  }

  get cvmCode(): string {
    return this.props.cvmCode;
  }

  get lines(): readonly StatementLine[] {
    return this.props.lines;
  }

  get shareCount(): ShareCount | undefined {
    return this.props.shareCount;
  }
}
