import type { ScreeningParameters } from '../value-objects/screening-parameters.vo.js';

export interface ScreeningParametersRepository {
  /** CFG-02: sem nada salvo, devolve os padrões. */
  load(): Promise<ScreeningParameters>;
  save(parameters: ScreeningParameters): Promise<void>;
  /** CFG-07: apaga o que foi salvo, e `load` volta aos padrões. */
  reset(): Promise<void>;
}
