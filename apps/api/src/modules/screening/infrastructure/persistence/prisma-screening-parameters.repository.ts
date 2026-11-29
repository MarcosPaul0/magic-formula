import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type { ScreeningParametersRepository } from '../../domain/repositories/screening-parameters.repository.js';
import { ScreeningParameters } from '../../domain/value-objects/screening-parameters.vo.js';
import { CURRENT_PARAMETERS_ID, ScreeningParametersMapper } from './screening-parameters.mapper.js';

export class PrismaScreeningParametersRepository implements ScreeningParametersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async load(): Promise<ScreeningParameters> {
    const row = await this.prisma
      .client()
      .screeningParametersRow.findUnique({ where: { id: CURRENT_PARAMETERS_ID } });
    return row ? ScreeningParametersMapper.toDomain(row) : ScreeningParameters.DEFAULTS;
  }

  async save(parameters: ScreeningParameters): Promise<void> {
    const row = ScreeningParametersMapper.toPersistence(parameters);
    await this.prisma.client().screeningParametersRow.upsert({
      where: { id: row.id },
      create: row,
      update: row,
    });
  }

  async reset(): Promise<void> {
    await this.prisma
      .client()
      .screeningParametersRow.deleteMany({ where: { id: CURRENT_PARAMETERS_ID } });
  }
}
