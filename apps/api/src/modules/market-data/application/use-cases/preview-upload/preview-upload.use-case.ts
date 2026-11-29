import { type Clock, ok, type Result } from '@mf/shared-kernel';

import { UploadPreview } from '../../../domain/model/upload-preview.entity.js';
import type { UploadPreviewRepository } from '../../../domain/repositories/upload-preview.repository.js';
import type { ImportSource } from '../../../domain/value-objects/import-source.vo.js';
import { UploadFileName } from '../../../domain/value-objects/upload-file-name.vo.js';
import type { FileTypeDetector } from '../../ports/file-type-detector.port.js';
import type { IdGenerator } from '../../ports/id-generator.port.js';
import type { UploadFileStore } from '../../ports/upload-file-store.port.js';
import type { UploadPreviewReadModel } from '../../read-models/upload-preview.read-model.js';
import type { ImportPipelines, PreparedImport } from '../import-file/import-pipeline.js';
import type { PreviewUploadCommand } from './preview-upload.command.js';

export interface PreviewUploadDependencies {
  readonly previews: UploadPreviewRepository;
  readonly uploadFiles: UploadFileStore;
  readonly detector: FileTypeDetector;
  readonly pipelines: ImportPipelines;
  readonly ids: IdGenerator;
  readonly clock: Clock;
}

interface InspectedFile {
  readonly detectedType: ImportSource;
  readonly prepared: PreparedImport;
}

function toReadModel(
  preview: UploadPreview,
  { detectedType, prepared }: InspectedFile,
): UploadPreviewReadModel {
  const { coveredPeriod, companyCount, tickerCount } = prepared.summary;
  return {
    previewId: preview.id,
    fileName: preview.fileName,
    detectedType,
    coveredPeriod: coveredPeriod && {
      start: coveredPeriod.start.toString(),
      end: coveredPeriod.end.toString(),
    },
    companyCount,
    tickerCount,
    recordCount: prepared.recordCount,
    warningCount: prepared.warningCount,
  };
}

/** UPL-03: guarda, detecta e analisa o arquivo; só `upload_preview` é gravada. */
export class PreviewUploadUseCase {
  constructor(private readonly deps: PreviewUploadDependencies) {}

  async execute(command: PreviewUploadCommand): Promise<Result<UploadPreviewReadModel>> {
    const name = UploadFileName.create(command.originalName);
    if (!name.ok) return name;
    const fileName = name.value.value;
    const previewId = this.deps.ids.next();
    const storedPath = await this.saveOrDiscard(previewId, command.filePath, fileName);
    if (!storedPath.ok) return storedPath;
    const inspected = await this.inspectOrDiscard(previewId, storedPath.value, fileName);
    if (!inspected.ok) return inspected;
    const preview = UploadPreview.of({
      id: previewId,
      fileName,
      storedPath: storedPath.value,
      detectedType: inspected.value.detectedType,
      createdAt: this.deps.clock.now(),
    });
    await this.deps.previews.save(preview);
    return ok(toReadModel(preview, inspected.value));
  }

  /** UPL-14: um `save` que falha não pode deixar a pasta da prévia, que a limpeza nunca veria. */
  private async saveOrDiscard(
    previewId: string,
    filePath: string,
    fileName: string,
  ): Promise<Result<string>> {
    let isSaved = false;
    try {
      const stored = await this.deps.uploadFiles.save(previewId, filePath, fileName);
      isSaved = stored.ok;
      return stored;
    } finally {
      if (!isSaved) await this.deps.uploadFiles.delete(previewId);
    }
  }

  /** UPL-06 e UPL-07: arquivo recusado não fica guardado, nem quando a leitura lança exceção. */
  private async inspectOrDiscard(
    previewId: string,
    storedPath: string,
    fileName: string,
  ): Promise<Result<InspectedFile>> {
    let isAccepted = false;
    try {
      const inspected = await this.inspect(storedPath, fileName);
      isAccepted = inspected.ok;
      return inspected;
    } finally {
      if (!isAccepted) await this.deps.uploadFiles.delete(previewId);
    }
  }

  private async inspect(storedPath: string, originalName: string): Promise<Result<InspectedFile>> {
    const detectedType = await this.deps.detector.detect(storedPath, originalName);
    if (!detectedType.ok) return detectedType;
    const prepared = await this.deps.pipelines[detectedType.value].prepare(storedPath);
    if (!prepared.ok) return prepared;
    return ok({ detectedType: detectedType.value, prepared: prepared.value });
  }
}
