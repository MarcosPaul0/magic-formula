import type { DataImportHistoryItem, ImportRunSourceDto, ImportSourceDto } from '@mf/contracts';

export const SOURCE_RESULT_LABELS: Readonly<Record<ImportRunSourceDto['result'], string>> = {
  PENDING: 'Na fila',
  RUNNING: 'Em andamento',
  SUCCEEDED: 'Importado',
  NOT_MODIFIED: 'Sem novidade',
  SKIPPED: 'Já importado',
  FAILED: 'Falhou',
};

export const IMPORT_TYPE_LABELS: Readonly<Record<ImportSourceDto, string>> = {
  CVM_COMPANIES: 'Cadastro da CVM',
  CVM_TICKERS: 'FCA da CVM',
  CVM_QUARTERLY: 'ITR da CVM',
  CVM_ANNUAL: 'DFP da CVM',
  B3_QUOTES: 'COTAHIST da B3',
  B3_IBOVESPA: 'Ibovespa da B3',
  B3_SECTORS: 'Classificação setorial da B3',
  BCB_CDI: 'CDI do Banco Central',
};

export const IMPORT_RESULT_LABELS: Readonly<Record<DataImportHistoryItem['result'], string>> = {
  RUNNING: 'Em andamento',
  SUCCEEDED: 'Importado',
  SKIPPED: 'Já importado',
  FAILED: 'Falhou',
};
