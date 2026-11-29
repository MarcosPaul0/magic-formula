import type { ScreeningParametersRepository } from '../../src/modules/screening/domain/repositories/screening-parameters.repository.js';
import { ScreeningParameters } from '../../src/modules/screening/domain/value-objects/screening-parameters.vo.js';

export class InMemoryScreeningParametersRepository implements ScreeningParametersRepository {
  private saved: ScreeningParameters | undefined;

  load(): Promise<ScreeningParameters> {
    return Promise.resolve(this.saved ?? ScreeningParameters.DEFAULTS);
  }

  save(parameters: ScreeningParameters): Promise<void> {
    this.saved = parameters;
    return Promise.resolve();
  }

  reset(): Promise<void> {
    this.saved = undefined;
    return Promise.resolve();
  }
}
