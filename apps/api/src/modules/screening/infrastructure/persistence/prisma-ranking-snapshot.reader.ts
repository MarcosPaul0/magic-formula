import type { Prisma } from '../../../../shared/infrastructure/prisma/generated/client.js';
import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type { RankingSnapshotReader } from '../../application/ports/ranking-snapshot-reader.port.js';
import {
  type CompanyCalculationReadModel,
  type PositionHistoryEntryReadModel,
  type RankingSnapshotReadModel,
  type RankingSnapshotSummaryReadModel,
  toRankedCompanyReadModel,
  toRankingSnapshotReadModel,
} from '../../application/read-models/ranking-snapshot.read-model.js';
import { RankingSnapshotMapper, type RankingSnapshotRecord } from './ranking-snapshot.mapper.js';

/** SNP-12: o mais recente primeiro; o id desempata dois snapshots do mesmo instante. */
const NEWEST_FIRST: Prisma.RankingSnapshotRowOrderByWithRelationInput[] = [
  { createdAt: 'desc' },
  { id: 'desc' },
];

function summaryOf(row: RankingSnapshotRecord): RankingSnapshotSummaryReadModel {
  return {
    id: row.id,
    asOf: row.asOf,
    createdAt: row.createdAt.toISOString(),
    algorithmVersion: row.algorithmVersion,
    universeSize: row.universeSize,
  };
}

/** CQRS leve: a ordem sai do SQL; as linhas passam pelo mapper para ler a memória gravada. */
export class PrismaRankingSnapshotReader implements RankingSnapshotReader {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<readonly RankingSnapshotSummaryReadModel[]> {
    const rows = await this.prisma.client().rankingSnapshotRow.findMany({ orderBy: NEWEST_FIRST });
    return rows.map(summaryOf);
  }

  async findById(snapshotId: string): Promise<RankingSnapshotReadModel | undefined> {
    const row = await this.prisma.client().rankingSnapshotRow.findUnique({
      where: { id: snapshotId },
      include: { companies: true },
    });
    if (!row) return undefined;
    return toRankingSnapshotReadModel(RankingSnapshotMapper.toDomain(row, row.companies));
  }

  async findLatest(): Promise<RankingSnapshotReadModel | undefined> {
    const row = await this.prisma.client().rankingSnapshotRow.findFirst({
      orderBy: NEWEST_FIRST,
      include: { companies: true },
    });
    if (!row) return undefined;
    return toRankingSnapshotReadModel(RankingSnapshotMapper.toDomain(row, row.companies));
  }

  async findCompany(
    snapshotId: string,
    ticker: string,
  ): Promise<CompanyCalculationReadModel | undefined> {
    const row = await this.prisma.client().rankedCompanyRow.findUnique({
      where: { snapshotId_ticker: { snapshotId, ticker } },
      include: { snapshot: true },
    });
    if (!row) return undefined;
    return {
      snapshot: summaryOf(row.snapshot),
      company: toRankedCompanyReadModel(RankingSnapshotMapper.companyToDomain(row)),
    };
  }

  /** HIS-03: data-base decrescente e, na mesma data-base, criação decrescente. */
  async positionHistory(ticker: string): Promise<readonly PositionHistoryEntryReadModel[]> {
    const rows = await this.prisma.client().rankingSnapshotRow.findMany({
      orderBy: [{ asOf: 'desc' }, ...NEWEST_FIRST],
      include: {
        companies: {
          where: { ticker },
          select: { finalPosition: true, decile: true, isTopRanked: true },
        },
      },
    });
    return rows.map((row) => {
      const company = row.companies[0];
      return {
        snapshotId: row.id,
        asOf: row.asOf,
        createdAt: row.createdAt.toISOString(),
        isRanked: company !== undefined,
        finalPosition: company?.finalPosition,
        decile: company?.decile,
        isTopRanked: company?.isTopRanked ?? false,
      };
    });
  }
}
