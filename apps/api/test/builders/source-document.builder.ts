import type { SourceDocumentFacts } from '../../src/modules/screening/domain/value-objects/company-facts.vo.js';
import { localDate } from './dates.js';

export function aSourceDocument(overrides: Partial<SourceDocumentFacts> = {}): SourceDocumentFacts {
  return {
    type: 'QUARTERLY',
    referenceDate: localDate('2026-06-30'),
    version: 1,
    receivedAt: localDate('2026-08-12'),
    link: 'http://www.rad.cvm.gov.br/itr',
    ...overrides,
  };
}
