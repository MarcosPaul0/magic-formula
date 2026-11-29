import type { ScreeningParametersRepository } from '../../../domain/repositories/screening-parameters.repository.js';
import {
  type ScreeningParametersReadModel,
  toScreeningParametersReadModel,
} from '../../read-models/screening-parameters.read-model.js';

/** API-06. */
export class GetScreeningParametersHandler {
  constructor(private readonly parameters: ScreeningParametersRepository) {}

  async execute(): Promise<ScreeningParametersReadModel> {
    return toScreeningParametersReadModel(await this.parameters.load());
  }
}
