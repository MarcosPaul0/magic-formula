/** backend-nestjs.md: portas transversais injetadas por Symbol, nunca pela classe concreta. */
export const UNIT_OF_WORK = Symbol('UNIT_OF_WORK');
export const CLOCK = Symbol('CLOCK');
export const DOMAIN_EVENT_PUBLISHER = Symbol('DOMAIN_EVENT_PUBLISHER');
export const DATABASE_PROBE = Symbol('DATABASE_PROBE');
export const HTTP_DOWNLOADER = Symbol('HTTP_DOWNLOADER');
export const FILE_STORAGE = Symbol('FILE_STORAGE');
