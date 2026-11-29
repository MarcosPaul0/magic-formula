import { err, ok, type Result } from '@mf/shared-kernel';

import { RankedCompanyNotFoundError } from '../../../domain/errors/ranked-company-not-found.error.js';
import { RankingSnapshotNotFoundError } from '../../../domain/errors/ranking-snapshot-not-found.error.js';
import type { RankingSnapshotReader } from '../../ports/ranking-snapshot-reader.port.js';
import type { CompanyCalculationReadModel } from '../../read-models/ranking-snapshot.read-model.js';
import type { GetCompanyCalculationQuery } from './get-company-calculation.query.js';

/** RF-IND-05, DET-05, DET-06, DET-08: a memória de cálculo de uma empresa num snapshot. */
export class GetCompanyCalculationHandler {
  constructor(private readonly reader: RankingSnapshotReader) {}

  async execute(
    query: GetCompanyCalculationQuery,
  ): Promise<
    Result<CompanyCalculationReadModel, RankingSnapshotNotFoundError | RankedCompanyNotFoundError>
  > {
    const snapshotId = query.snapshotId ?? (await this.reader.findLatest())?.id;
    if (snapshotId === undefined) return err(new RankingSnapshotNotFoundError(undefined));
    const calculation = await this.reader.findCompany(snapshotId, query.ticker);
    if (calculation) return ok(calculation);
    if (!(await this.reader.findById(snapshotId))) {
      return err(new RankingSnapshotNotFoundError(snapshotId));
    }
    return err(new RankedCompanyNotFoundError(query.ticker, snapshotId));
  }
}
