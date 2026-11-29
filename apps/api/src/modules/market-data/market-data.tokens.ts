/** backend-nestjs.md: portas e repositórios do contexto, injetados por Symbol. */
export const FINANCIAL_STATEMENT_REPOSITORY = Symbol('FINANCIAL_STATEMENT_REPOSITORY');
export const MARKET_RECORDS_REPOSITORY = Symbol('MARKET_RECORDS_REPOSITORY');
export const DATA_IMPORT_REPOSITORY = Symbol('DATA_IMPORT_REPOSITORY');
export const IMPORT_RUN_REPOSITORY = Symbol('IMPORT_RUN_REPOSITORY');
export const DOWNLOAD_VALIDATOR_REPOSITORY = Symbol('DOWNLOAD_VALIDATOR_REPOSITORY');
export const UPLOAD_PREVIEW_REPOSITORY = Symbol('UPLOAD_PREVIEW_REPOSITORY');
export const B3_HOLIDAY_REPOSITORY = Symbol('B3_HOLIDAY_REPOSITORY');
export const DATA_STATUS_READER = Symbol('DATA_STATUS_READER');
export const DATA_IMPORT_HISTORY_READER = Symbol('DATA_IMPORT_HISTORY_READER');
export const FUNDAMENTALS_READER = Symbol('FUNDAMENTALS_READER');
export const IMPORT_PIPELINES = Symbol('IMPORT_PIPELINES');
export const FILE_TYPE_DETECTOR = Symbol('FILE_TYPE_DETECTOR');
export const FILE_HASHER = Symbol('FILE_HASHER');
export const ID_GENERATOR = Symbol('ID_GENERATOR');
export const IMPORT_LOGGER = Symbol('IMPORT_LOGGER');
export const UPLOAD_FILE_STORE = Symbol('UPLOAD_FILE_STORE');
export const SOURCE_FILE_PROVIDER = Symbol('SOURCE_FILE_PROVIDER');
/** DL-10: a lista fechada de 02. Só testes de integração trocam, por um servidor local. */
export const SOURCE_BASE_URLS = Symbol('SOURCE_BASE_URLS');
