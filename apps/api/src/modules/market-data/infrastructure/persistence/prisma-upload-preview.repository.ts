import type { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import { UploadPreview } from '../../domain/model/upload-preview.entity.js';
import type { UploadPreviewRepository } from '../../domain/repositories/upload-preview.repository.js';
import { IMPORT_SOURCES, storedEnum } from './stored-enum.js';

interface UploadPreviewRow {
  readonly id: string;
  readonly fileName: string;
  readonly storedPath: string;
  readonly detectedType: string;
  readonly createdAt: Date;
}

function toUploadPreview(row: UploadPreviewRow): UploadPreview {
  return UploadPreview.of({ ...row, detectedType: storedEnum(row.detectedType, IMPORT_SOURCES) });
}

export class PrismaUploadPreviewRepository implements UploadPreviewRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(preview: UploadPreview): Promise<void> {
    await this.prisma.client().uploadPreview.create({
      data: {
        id: preview.id,
        fileName: preview.fileName,
        storedPath: preview.storedPath,
        detectedType: preview.detectedType,
        createdAt: preview.createdAt,
      },
    });
  }

  async findById(id: string): Promise<UploadPreview | undefined> {
    const row = await this.prisma.client().uploadPreview.findUnique({ where: { id } });
    return row ? toUploadPreview(row) : undefined;
  }

  async findAll(): Promise<readonly UploadPreview[]> {
    const rows = await this.prisma.client().uploadPreview.findMany();
    return rows.map(toUploadPreview);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.client().uploadPreview.deleteMany({ where: { id } });
  }
}
