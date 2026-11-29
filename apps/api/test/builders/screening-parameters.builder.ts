import {
  ScreeningParameters,
  type ScreeningParametersInput,
} from '../../src/modules/screening/domain/value-objects/screening-parameters.vo.js';

const { DEFAULTS } = ScreeningParameters;

export function aScreeningParameters(
  overrides: Partial<ScreeningParametersInput> = {},
): ScreeningParameters {
  const parameters = ScreeningParameters.create({
    minDailyLiquidity: DEFAULTS.minDailyLiquidity,
    liquidityWindowSessions: DEFAULTS.liquidityWindowSessions,
    minMarketCap: DEFAULTS.minMarketCap,
    maxStatementAgeDays: DEFAULTS.maxStatementAgeDays,
    recentResultsDays: DEFAULTS.recentResultsDays,
    blockRecentResults: DEFAULTS.blockRecentResults,
    floorNegativeWorkingCapital: DEFAULTS.floorNegativeWorkingCapital,
    includeLeasesInDebt: DEFAULTS.includeLeasesInDebt,
    includeMinorityInterestInEv: DEFAULTS.includeMinorityInterestInEv,
    maxSessionsWithoutTrade: DEFAULTS.maxSessionsWithoutTrade,
    excludeJudicialRecovery: DEFAULTS.excludeJudicialRecovery,
    excludedSectors: DEFAULTS.excludedSectors,
    ...overrides,
  });
  if (!parameters.ok) throw parameters.error;
  return parameters.value;
}
