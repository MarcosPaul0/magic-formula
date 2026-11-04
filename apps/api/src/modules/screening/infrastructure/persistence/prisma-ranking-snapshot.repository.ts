import type { LocalDate } from '@mf/shared-kernel';

import { Prisma } from '../../../../shared/infrastructure/prisma/generated/client.js';
import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type { RankingSnapshot } from '../../domain/model/ranking-snapshot.aggregate.js';
import type { RankingSnapshotRepository } from '../../domain/repositories/ranking-snapshot.repository.js';
import { RankingSnapshotMapper } from './ranking-snapshot.mapper.js';

const UNIQUE_VIOLATION = 'P2002';

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === UNIQUE_VIOLATION;
}

/** RF-RNK-03: só insere; nenhuma escrita altera um snapshot guardado (SNP-07). */
export class PrismaRankingSnapshotRepository implements RankingSnapshotRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(snapshot: RankingSnapshot): Promise<RankingSnapshot> {
    const records = RankingSnapshotMapper.toPersistence(snapshot);
    const client = this.prisma.client();
    try {
      await client.rankingSnapshotRow.create({ data: records.snapshot });
    } catch (error) {
      // SNP-05: a violação de (data-base, hash) é outro cálculo igual que gravou primeiro.
      const existing = isUniqueViolation(error)
        ? await this.findByAsOfAndContentHash(snapshot.asOf, snapshot.contentHash)
        : undefined;
      if (existing) return existing;
      throw error;
    }
    await client.rankedCompanyRow.createMany({ data: [...records.companies] });
    return snapshot;
  }

  async findByAsOfAndContentHash(
    asOf: LocalDate,
    contentHash: string,
  ): Promise<RankingSnapshot | undefined> {
    const row = await this.prisma.client().rankingSnapshotRow.findUnique({
      where: { asOf_contentHash: { asOf: asOf.toString(), contentHash } },
      include: { companies: true },
    });
    return row ? RankingSnapshotMapper.toDomain(row, row.companies) : undefined;
  }
}
