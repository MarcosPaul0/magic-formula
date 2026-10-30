/** Tipo de dado de uma importação (REG-01). `BCB_CDI` só existe por download (design). */
export type ImportSource =
  | 'CVM_COMPANIES'
  | 'CVM_TICKERS'
  | 'CVM_QUARTERLY'
  | 'CVM_ANNUAL'
  | 'B3_QUOTES'
  | 'B3_IBOVESPA'
  | 'B3_SECTORS'
  | 'BCB_CDI';
