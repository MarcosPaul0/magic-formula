import type { LocalDate } from '@mf/shared-kernel';

import type { StatementType } from '../../../domain/model/financial-statement.aggregate.js';

/** Fontes que o agendamento dispara separadas (SCH-01). */
export type UpdateSourceGroup = 'cvm' | 'quotes' | 'cdi';

export const ALL_UPDATE_SOURCE_GROUPS: readonly UpdateSourceGroup[] = ['cvm', 'quotes', 'cdi'];

/** RF-ING-01: ano corrente e 2 anteriores, de ITR e de DFP. */
const STATEMENT_YEARS_BACK = [0, 1, 2] as const;

export type ImportRunTask =
  | { readonly kind: 'companies' }
  | { readonly kind: 'tickers'; readonly year: number }
  | { readonly kind: 'statements'; readonly statementType: StatementType; readonly year: number }
  | { readonly kind: 'quotes' }
  | { readonly kind: 'cdi' }
  | { readonly kind: 'upload'; readonly previewId: string };

export interface LabeledImportRunTask {
  /** Nome que a tela mostra na linha da fonte. */
  readonly label: string;
  readonly task: ImportRunTask;
}

/** O que `ProcessImportRunUseCase` percorre: a tarefa com o ID da sua linha na execução. */
export interface PlannedImportSource extends LabeledImportRunTask {
  readonly sourceId: string;
}

function statementTasks(year: number): readonly LabeledImportRunTask[] {
  return STATEMENT_YEARS_BACK.flatMap((yearsBack) => {
    const statementYear = year - yearsBack;
    const suffix = `cia_aberta_${String(statementYear)}.zip`;
    return [
      {
        label: `itr_${suffix}`,
        task: { kind: 'statements', statementType: 'QUARTERLY', year: statementYear },
      },
      {
        label: `dfp_${suffix}`,
        task: { kind: 'statements', statementType: 'ANNUAL', year: statementYear },
      },
    ] as const;
  });
}

function cvmTasks(year: number): readonly LabeledImportRunTask[] {
  return [
    { label: 'cad_cia_aberta.csv', task: { kind: 'companies' } },
    { label: `fca_cia_aberta_${String(year)}.zip`, task: { kind: 'tickers', year } },
    ...statementTasks(year),
  ];
}

/** DL-01: cadastro, FCA, os 6 arquivos ITR/DFP, COTAHIST e CDI, nessa ordem. */
export function planUpdateTasks(
  groups: readonly UpdateSourceGroup[],
  today: LocalDate,
): readonly LabeledImportRunTask[] {
  return [
    ...(groups.includes('cvm') ? cvmTasks(today.year) : []),
    ...(groups.includes('quotes')
      ? [{ label: 'COTAHIST', task: { kind: 'quotes' } } as const]
      : []),
    ...(groups.includes('cdi') ? [{ label: 'CDI', task: { kind: 'cdi' } } as const] : []),
  ];
}
