import type {
  CompanyCalculationReadModel,
  PositionHistoryEntryReadModel,
  RankingSnapshotReadModel,
  RankingSnapshotSummaryReadModel,
} from '../read-models/ranking-snapshot.read-model.js';

/** CQRS leve: leituras dos snapshots prontas para a tela, sem passar pelo agregado. */
export interface RankingSnapshotReader {
  /** SNP-12: todos os snapshots, do mais recente para o mais antigo por data de criação. */
  list(): Promise<readonly RankingSnapshotSummaryReadModel[]>;
  findById(snapshotId: string): Promise<RankingSnapshotReadModel | undefined>;
  /** WEB-01: o de criação mais recente. */
  findLatest(): Promise<RankingSnapshotReadModel | undefined>;
  findCompany(snapshotId: string, ticker: string): Promise<CompanyCalculationReadModel | undefined>;
  /** HIS-01..03: uma entrada por snapshot, com a empresa ou sem ela. */
  positionHistory(ticker: string): Promise<readonly PositionHistoryEntryReadModel[]>;
}
