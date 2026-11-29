import type { UploadPreview } from '../model/upload-preview.entity.js';

export interface UploadPreviewRepository {
  save(preview: UploadPreview): Promise<void>;
  findById(id: string): Promise<UploadPreview | undefined>;
  findAll(): Promise<readonly UploadPreview[]>;
  delete(id: string): Promise<void>;
}
