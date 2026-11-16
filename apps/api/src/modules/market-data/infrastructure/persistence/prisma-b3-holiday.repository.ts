import type { LocalDate } from '@mf/shared-kernel';

import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type { B3Holiday } from '../../domain/model/b3-holiday.entity.js';
import type { B3HolidayRepository } from '../../domain/repositories/b3-holiday.repository.js';
import { toB3Holiday, toB3HolidayRow } from './b3-holiday.mapper.js';

export class PrismaB3HolidayRepository implements B3HolidayRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByDate(date: LocalDate): Promise<B3Holiday | undefined> {
    const row = await this.prisma.client().b3Holiday.findUnique({
      where: { date: date.toString() },
    });
    return row ? toB3Holiday(row) : undefined;
  }

  async findBetween(from: LocalDate, to: LocalDate): Promise<readonly B3Holiday[]> {
    // Datas AAAA-MM-DD ordenam como texto na mesma ordem do calendário.
    const rows = await this.prisma.client().b3Holiday.findMany({
      where: { date: { gte: from.toString(), lte: to.toString() } },
      orderBy: { date: 'asc' },
    });
    return rows.map(toB3Holiday);
  }

  async save(holiday: B3Holiday): Promise<void> {
    const row = toB3HolidayRow(holiday);
    await this.prisma.client().b3Holiday.upsert({
      where: { date: row.date },
      create: row,
      update: { description: row.description },
    });
  }

  async delete(date: LocalDate): Promise<void> {
    await this.prisma.client().b3Holiday.deleteMany({ where: { date: date.toString() } });
  }
}
