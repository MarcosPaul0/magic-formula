import { Cnpj, Decimal, type LocalDate } from '@mf/shared-kernel';

import {
  FinancialStatement,
  type StatementType,
} from '../../src/modules/market-data/domain/model/financial-statement.aggregate.js';
import { ShareCount } from '../../src/modules/market-data/domain/value-objects/share-count.vo.js';
import { StatementLine } from '../../src/modules/market-data/domain/value-objects/statement-line.vo.js';
import { localDate } from './dates.js';

function unwrapCnpj(input: string): Cnpj {
  const cnpj = Cnpj.create(input);
  if (!cnpj.ok) throw cnpj.error;
  return cnpj.value;
}

function decimal(input: string): Decimal {
  const value = Decimal.fromString(input);
  if (!value.ok) throw value.error;
  return value.value;
}

export function aStatementLine(accountCode = '3.05', value = '3805395000'): StatementLine {
  return StatementLine.of({
    scope: 'CONSOLIDATED',
    accountCode,
    periodOrder: 'LATEST',
    periodStart: localDate('2026-01-01'),
    periodEnd: localDate('2026-06-30'),
    description: 'Resultado Antes do Resultado Financeiro e dos Tributos',
    value: decimal(value),
  });
}

class FinancialStatementBuilder {
  private cnpj = '84.429.695/0001-11';
  private referenceDate: LocalDate = localDate('2026-06-30');
  private version = 1;
  private type: StatementType = 'QUARTERLY';
  private receivedAt: LocalDate = localDate('2026-08-12');
  private lines: readonly StatementLine[] = [];
  private shareCount: ShareCount | undefined;

  withCnpj(cnpj: string): this {
    this.cnpj = cnpj;
    return this;
  }

  withReferenceDate(iso: string): this {
    this.referenceDate = localDate(iso);
    return this;
  }

  withVersion(version: number): this {
    this.version = version;
    return this;
  }

  withType(type: StatementType): this {
    this.type = type;
    return this;
  }

  withReceivedAt(iso: string): this {
    this.receivedAt = localDate(iso);
    return this;
  }

  withLines(lines: readonly StatementLine[]): this {
    this.lines = lines;
    return this;
  }

  withShareCount(commonPaidIn: string): this {
    this.shareCount = ShareCount.of({
      commonPaidIn: decimal(commonPaidIn),
      preferredPaidIn: decimal('0'),
      commonTreasury: decimal('1488307'),
      preferredTreasury: decimal('0'),
    });
    return this;
  }

  build(): FinancialStatement {
    const statement = FinancialStatement.create({
      cnpj: unwrapCnpj(this.cnpj),
      referenceDate: this.referenceDate,
      version: this.version,
      type: this.type,
      receivedAt: this.receivedAt,
      link: 'http://www.rad.cvm.gov.br/documento',
      cvmCode: '005410',
      lines: this.lines,
      shareCount: this.shareCount,
    });
    if (!statement.ok) throw statement.error;
    return statement.value;
  }
}

export function aFinancialStatement(): FinancialStatementBuilder {
  return new FinancialStatementBuilder();
}
