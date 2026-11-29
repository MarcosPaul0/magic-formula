import type { UploadPreview } from '../../src/modules/market-data/domain/model/upload-preview.entity.js';
import type { UploadPreviewRepository } from '../../src/modules/market-data/domain/repositories/upload-preview.repository.js';

export class InMemoryUploadPreviewRepository implements UploadPreviewRepository {
  readonly previews = new Map<string, UploadPreview>();

  save(preview: UploadPreview): Promise<void> {
    this.previews.set(preview.id, preview);
    return Promise.resolve();
  }

  findById(id: string): Promise<UploadPreview | undefined> {
    return Promise.resolve(this.previews.get(id));
  }

  findAll(): Promise<readonly UploadPreview[]> {
    return Promise.resolve([...this.previews.values()]);
  }

  delete(id: string): Promise<void> {
    this.previews.delete(id);
    return Promise.resolve();
  }
}
