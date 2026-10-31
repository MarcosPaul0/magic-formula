import { DomainError } from '@mf/shared-kernel';

export type EbitTerm = 'ebitAnnual' | 'ebitYtd' | 'ebitPreviousYtd';

/** 03 §2.1: termo ausente não vira exceção; a empresa sai do universo como `dados_incompletos`. */
export class MissingEbitTermsError extends DomainError {
  readonly missingTerms: readonly EbitTerm[];

  constructor(missingTerms: readonly EbitTerm[]) {
    super(
      'MARKET_DATA_MISSING_EBIT_TERMS',
      `Faltam termos do EBIT dos últimos 12 meses: ${missingTerms.join(', ')}. Importe a demonstração que os contém.`,
      { missingTerms },
    );
    this.missingTerms = missingTerms;
  }
}
