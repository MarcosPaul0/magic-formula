import type { Decimal, LocalDate } from '@mf/shared-kernel';

import type { StatementType } from '../model/financial-statement.aggregate.js';
import type { StatementPeriodOrder, StatementScope } from './statement-line.vo.js';

/** Nomes de negócio das contas; os códigos da CVM ficam só na ACL. */
export type StatementFigureName =
  | 'ebit'
  | 'currentAssets'
  | 'cash'
  | 'financialInvestments'
  | 'currentLiabilities'
  | 'currentLoans'
  | 'nonCurrentLoans'
  | 'fixedAssets'
  | 'equity'
  | 'minorityInterest'
  | 'leaseLiabilities';

/** RF-IND-05: texto de exibição da conta de origem; nenhuma regra lê o código. */
export interface StatementFigureSource {
  readonly accountCode: string;
  readonly description: string;
  readonly value: Decimal;
}

export interface StatementFigureLine {
  readonly scope: StatementScope;
  readonly figure: StatementFigureName;
  readonly periodOrder: StatementPeriodOrder;
  readonly periodStart: LocalDate;
  readonly periodEnd: LocalDate;
  readonly value: Decimal;
  /** Contas que formam o valor: uma, ou uma por subconta no arrendamento (IND-14). */
  readonly sources: readonly StatementFigureSource[];
}

export interface OutstandingShares {
  readonly commonOutstanding: Decimal;
  readonly preferredOutstanding: Decimal;
}

/** Uma versão de ITR ou DFP vista pelo cálculo: sem contas CVM e sem detalhes de gravação. */
export interface StatementFacts {
  readonly type: StatementType;
  readonly referenceDate: LocalDate;
  readonly version: number;
  readonly receivedAt: LocalDate;
  readonly link: string;
  readonly lines: readonly StatementFigureLine[];
  readonly shares: OutstandingShares | undefined;
}
