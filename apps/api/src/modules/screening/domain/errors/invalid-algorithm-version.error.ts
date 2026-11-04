import { DomainError } from '@mf/shared-kernel';

/** RNF-PRE-05: a versão do algoritmo segue semver. */
export class InvalidAlgorithmVersionError extends DomainError {
  constructor(value: string) {
    super(
      'RANKING_ALGORITHM_VERSION_INVALID',
      `Versão do algoritmo "${value}" inválida. Use o formato MAIOR.MENOR.CORREÇÃO, como 1.0.0.`,
      { value },
    );
  }
}
