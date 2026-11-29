import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type {
  DownloadValidator,
  DownloadValidatorRepository,
} from '../../domain/repositories/download-validator.repository.js';

export class PrismaDownloadValidatorRepository implements DownloadValidatorRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(url: string): Promise<DownloadValidator | undefined> {
    const row = await this.prisma.client().downloadValidator.findUnique({ where: { url } });
    if (!row) return undefined;
    return { etag: row.etag ?? undefined, lastModified: row.lastModified ?? undefined };
  }

  async save(url: string, validator: DownloadValidator): Promise<void> {
    const row = { etag: validator.etag ?? null, lastModified: validator.lastModified ?? null };
    await this.prisma.client().downloadValidator.upsert({
      where: { url },
      create: { url, ...row },
      update: row,
    });
  }
}
