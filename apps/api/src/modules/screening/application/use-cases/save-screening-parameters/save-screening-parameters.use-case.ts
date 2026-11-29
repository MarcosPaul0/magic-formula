import { Decimal, ok, type Result, type UnitOfWork } from '@mf/shared-kernel';

import type { ScreeningParametersRepository } from '../../../domain/repositories/screening-parameters.repository.js';
import { ScreeningParameters } from '../../../domain/value-objects/screening-parameters.vo.js';
import {
  type ScreeningParametersReadModel,
  toScreeningParametersReadModel,
} from '../../read-models/screening-parameters.read-model.js';
import type { SaveScreeningParametersCommand } from './save-screening-parameters.command.js';

/** RF-CFG-01: `PUT` substitui tudo; qualquer valor inválido impede o salvamento inteiro (CFG-03). */
export class SaveScreeningParametersUseCase {
  constructor(
    private readonly parameters: ScreeningParametersRepository,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async execute(
    command: SaveScreeningParametersCommand,
  ): Promise<Result<ScreeningParametersReadModel>> {
    const minDailyLiquidity = Decimal.fromString(command.minDailyLiquidity);
    if (!minDailyLiquidity.ok) return minDailyLiquidity;
    const minMarketCap = Decimal.fromString(command.minMarketCap);
    if (!minMarketCap.ok) return minMarketCap;
    const parameters = ScreeningParameters.create({
      ...command,
      minDailyLiquidity: minDailyLiquidity.value,
      minMarketCap: minMarketCap.value,
    });
    if (!parameters.ok) return parameters;
    await this.unitOfWork.run(() => this.parameters.save(parameters.value));
    return ok(toScreeningParametersReadModel(parameters.value));
  }
}
