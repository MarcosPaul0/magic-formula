import { Decimal } from '@mf/shared-kernel';

import { ScreeningParameters } from '../../domain/value-objects/screening-parameters.vo.js';

export const CURRENT_PARAMETERS_ID = 'current';

export interface ScreeningParametersRecord {
  readonly id: string;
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
  readonly excludedSectors: string;
}

/** O banco é só nosso: valor inválido é dado corrompido, e não erro esperado. */
function storedDecimal(value: string): Decimal {
  const decimal = Decimal.fromString(value);
  if (!decimal.ok) throw decimal.error;
  return decimal.value;
}

function storedSectors(json: string): readonly string[] {
  const sectors: unknown = JSON.parse(json);
  if (!Array.isArray(sectors)) throw new RangeError(`Setores excluídos inválidos na base: ${json}`);
  return sectors.map(String);
}

export const ScreeningParametersMapper = {
  toDomain(row: ScreeningParametersRecord): ScreeningParameters {
    const parameters = ScreeningParameters.create({
      minDailyLiquidity: storedDecimal(row.minDailyLiquidity),
      liquidityWindowSessions: row.liquidityWindowSessions,
      minMarketCap: storedDecimal(row.minMarketCap),
      maxStatementAgeDays: row.maxStatementAgeDays,
      recentResultsDays: row.recentResultsDays,
      blockRecentResults: row.blockRecentResults,
      floorNegativeWorkingCapital: row.floorNegativeWorkingCapital,
      includeLeasesInDebt: row.includeLeasesInDebt,
      includeMinorityInterestInEv: row.includeMinorityInterestInEv,
      maxSessionsWithoutTrade: row.maxSessionsWithoutTrade,
      excludeJudicialRecovery: row.excludeJudicialRecovery,
      excludedSectors: storedSectors(row.excludedSectors),
    });
    if (!parameters.ok) throw parameters.error;
    return parameters.value;
  },

  toPersistence(parameters: ScreeningParameters): ScreeningParametersRecord {
    return {
      id: CURRENT_PARAMETERS_ID,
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
      excludedSectors: JSON.stringify(parameters.excludedSectors),
    };
  },
};
