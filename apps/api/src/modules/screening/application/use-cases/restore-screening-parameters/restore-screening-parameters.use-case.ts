import type { UnitOfWork } from '@mf/shared-kernel';

import type { ScreeningParametersRepository } from '../../../domain/repositories/screening-parameters.repository.js';
import { ScreeningParameters } from '../../../domain/value-objects/screening-parameters.vo.js';
import {
  type ScreeningParametersReadModel,
  toScreeningParametersReadModel,
} from '../../read-models/screening-parameters.read-model.js';

/** CFG-07: "Restaurar padrões do livro". */
export class RestoreScreeningParametersUseCase {
  constructor(
    private readonly parameters: ScreeningParametersRepository,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async execute(): Promise<ScreeningParametersReadModel> {
    await this.unitOfWork.run(() => this.parameters.reset());
    return toScreeningParametersReadModel(ScreeningParameters.DEFAULTS);
  }
}
