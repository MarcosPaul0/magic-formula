import { err, ok, type Result, ValueObject } from '@mf/shared-kernel';

import { InvalidAlgorithmVersionError } from '../errors/invalid-algorithm-version.error.js';

/** RNF-PRE-05: versão das regras de 03; o histórico fica em "Versões do algoritmo" no doc 03. */
export const CURRENT_ALGORITHM_VERSION = '1.0.0';

const SEMVER_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export class AlgorithmVersion extends ValueObject<{ readonly value: string }> {
  private constructor(value: string) {
    super({ value });
  }

  static create(value: string): Result<AlgorithmVersion, InvalidAlgorithmVersionError> {
    if (!SEMVER_PATTERN.test(value)) return err(new InvalidAlgorithmVersionError(value));
    return ok(new AlgorithmVersion(value));
  }

  static current(): AlgorithmVersion {
    return new AlgorithmVersion(CURRENT_ALGORITHM_VERSION);
  }

  get value(): string {
    return this.props.value;
  }

  override toString(): string {
    return this.props.value;
  }
}
