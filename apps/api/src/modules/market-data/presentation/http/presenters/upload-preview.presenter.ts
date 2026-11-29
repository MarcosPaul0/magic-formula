import type { UploadPreviewResponse } from '@mf/contracts';

import type { UploadPreviewReadModel } from '../../../application/read-models/upload-preview.read-model.js';

export function toUploadPreviewResponse(preview: UploadPreviewReadModel): UploadPreviewResponse {
  return {
    ...preview,
    coveredPeriod: preview.coveredPeriod ?? null,
    companyCount: preview.companyCount ?? null,
    tickerCount: preview.tickerCount ?? null,
  };
}
