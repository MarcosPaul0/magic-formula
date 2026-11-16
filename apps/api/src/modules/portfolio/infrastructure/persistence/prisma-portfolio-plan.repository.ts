import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type { PortfolioPlan } from '../../domain/model/portfolio-plan.aggregate.js';
import type { PortfolioPlanRepository } from '../../domain/repositories/portfolio-plan.repository.js';
import { PortfolioPlanMapper } from './portfolio-plan.mapper.js';

/** RF-CAR-01: o plano e as filhas são gravados e apagados juntos, na transação corrente. */
export class PrismaPortfolioPlanRepository implements PortfolioPlanRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findCurrent(): Promise<PortfolioPlan | undefined> {
    const client = this.prisma.client();
    const plan = await client.portfolioPlanRow.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!plan) return undefined;
    const where = { planId: plan.id };
    return PortfolioPlanMapper.toDomain({
      plan,
      tranches: await client.portfolioTrancheRow.findMany({ where, orderBy: { number: 'asc' } }),
      items: await client.portfolioRecommendationItemRow.findMany({
        where,
        orderBy: [{ trancheNumber: 'asc' }, { sortOrder: 'asc' }],
      }),
      positions: await client.portfolioPositionRow.findMany({
        where,
        orderBy: [{ trancheNumber: 'asc' }, { ticker: 'asc' }],
      }),
      deviations: await client.portfolioDeviationRow.findMany({
        where,
        orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
      }),
    });
  }

  /** As filhas são trocadas inteiras: o agregado é a fonte da verdade. */
  async save(plan: PortfolioPlan): Promise<void> {
    const records = PortfolioPlanMapper.toPersistence(plan);
    const client = this.prisma.client();
    await client.portfolioPlanRow.upsert({
      where: { id: records.plan.id },
      create: records.plan,
      update: records.plan,
    });
    await this.deleteChildren(plan.id);
    await client.portfolioTrancheRow.createMany({ data: [...records.tranches] });
    await client.portfolioRecommendationItemRow.createMany({ data: [...records.items] });
    await client.portfolioPositionRow.createMany({ data: [...records.positions] });
    await client.portfolioDeviationRow.createMany({ data: [...records.deviations] });
  }

  /** PLN-12. */
  async delete(planId: string): Promise<void> {
    await this.deleteChildren(planId);
    await this.prisma.client().portfolioPlanRow.deleteMany({ where: { id: planId } });
  }

  private async deleteChildren(planId: string): Promise<void> {
    const client = this.prisma.client();
    const where = { planId };
    await client.portfolioRecommendationItemRow.deleteMany({ where });
    await client.portfolioTrancheRow.deleteMany({ where });
    await client.portfolioPositionRow.deleteMany({ where });
    await client.portfolioDeviationRow.deleteMany({ where });
  }
}
