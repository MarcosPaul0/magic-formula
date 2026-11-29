import {
  type ExcludableSector,
  type ScreeningParameterName,
  ScreeningParameters,
} from '../../domain/value-objects/screening-parameters.vo.js';

export interface ScreeningParameterValuesReadModel {
  readonly minDailyLiquidity: string;
  readonly liquidityWindowSessions: number;
  readonly minMarketCap: string;
  readonly maxStatementAgeDays: number;
  readonly recentResultsDays: number;
  readonly blockRecentResults: boolean;
  readonly floorNegativeWorkingCapital: boolean;
  readonly includeLeasesInDebt: boolean;
  readonly includeMinorityInterestInEv: boolean;
  readonly maxSessionsWithoutTrade: number;
  readonly excludeJudicialRecovery: boolean;
  readonly excludedSectors: readonly ExcludableSector[];
}

export type ScreeningParameterValue = ScreeningParameterValuesReadModel[ScreeningParameterName];

export interface ScreeningParameterDescriptionReadModel {
  readonly name: ScreeningParameterName;
  readonly label: string;
  /** No mesmo formato de `values`, para a tela comparar enquanto o usuário digita (CFG-08). */
  readonly defaultValue: ScreeningParameterValue;
  readonly defaultDescription: string;
  readonly rangeDescription: string;
  readonly reference: 'Livro' | 'Adaptação B3';
}

export interface ScreeningParametersReadModel {
  readonly values: ScreeningParameterValuesReadModel;
  readonly parameters: readonly ScreeningParameterDescriptionReadModel[];
}

function valuesOf(parameters: ScreeningParameters): ScreeningParameterValuesReadModel {
  return {
    minDailyLiquidity: parameters.minDailyLiquidity.toString(),
    liquidityWindowSessions: parameters.liquidityWindowSessions,
    minMarketCap: parameters.minMarketCap.toString(),
    maxStatementAgeDays: parameters.maxStatementAgeDays,
    recentResultsDays: parameters.recentResultsDays,
    blockRecentResults: parameters.blockRecentResults,
    floorNegativeWorkingCapital: parameters.floorNegativeWorkingCapital,
    includeLeasesInDebt: parameters.includeLeasesInDebt,
    includeMinorityInterestInEv: parameters.includeMinorityInterestInEv,
    maxSessionsWithoutTrade: parameters.maxSessionsWithoutTrade,
    excludeJudicialRecovery: parameters.excludeJudicialRecovery,
    excludedSectors: parameters.excludedSectors,
  };
}

const DEFAULT_VALUES = valuesOf(ScreeningParameters.DEFAULTS);

const PARAMETER_NAMES: readonly ScreeningParameterName[] = [
  'minDailyLiquidity',
  'liquidityWindowSessions',
  'minMarketCap',
  'maxStatementAgeDays',
  'recentResultsDays',
  'blockRecentResults',
  'floorNegativeWorkingCapital',
  'includeLeasesInDebt',
  'includeMinorityInterestInEv',
  'maxSessionsWithoutTrade',
  'excludeJudicialRecovery',
  'excludedSectors',
];

/** CFG-10: cada parâmetro com o padrão, a faixa e a referência. */
export function toScreeningParametersReadModel(
  parameters: ScreeningParameters,
): ScreeningParametersReadModel {
  return {
    values: valuesOf(parameters),
    parameters: PARAMETER_NAMES.map((name) => {
      const { label, defaultDescription, rangeDescription, reference } =
        ScreeningParameters.DESCRIPTIONS[name];
      return {
        name,
        label,
        defaultValue: DEFAULT_VALUES[name],
        defaultDescription,
        rangeDescription,
        reference,
      };
    }),
  };
}
