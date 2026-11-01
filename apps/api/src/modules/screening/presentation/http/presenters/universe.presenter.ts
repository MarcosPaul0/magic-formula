import type { UniverseResponse } from '@mf/contracts';

import type { UniverseReadModel } from '../../../application/read-models/universe.read-model.js';

/** API-01: o que não existe viaja como `null`, e os decimais continuam em string. */
export function toUniverseResponse(universe: UniverseReadModel): UniverseResponse {
  return {
    asOf: universe.asOf,
    totals: { eligible: universe.eligible.length, excluded: universe.excluded.length },
    eligible: universe.eligible.map((company) => ({
      ...company,
      sector: company.sector ?? null,
      markers: [...company.markers],
    })),
    excluded: universe.excluded.map((company) => ({
      ...company,
      ticker: company.ticker ?? null,
      evidence: company.evidence.map((item) => ({ ...item })),
    })),
    reasons: universe.reasons.map((reason) => ({ ...reason })),
  };
}
