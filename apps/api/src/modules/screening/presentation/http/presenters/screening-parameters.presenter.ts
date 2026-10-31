import type { ScreeningParametersResponse } from '@mf/contracts';

import type { ScreeningParametersReadModel } from '../../../application/read-models/screening-parameters.read-model.js';

export function toScreeningParametersResponse(
  model: ScreeningParametersReadModel,
): ScreeningParametersResponse {
  return {
    values: { ...model.values, excludedSectors: [...model.values.excludedSectors] },
    parameters: model.parameters.map((parameter) => ({
      ...parameter,
      defaultValue:
        typeof parameter.defaultValue === 'object'
          ? [...parameter.defaultValue]
          : parameter.defaultValue,
    })),
  };
}
