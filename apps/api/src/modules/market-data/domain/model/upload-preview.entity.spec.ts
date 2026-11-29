import { describe, expect, it } from 'vitest';

import { UploadPreview } from './upload-preview.entity.js';

const CREATED_AT = new Date('2026-10-29T10:00:00.000Z');

function aPreview(): UploadPreview {
  return UploadPreview.of({
    id: 'preview-1',
    fileName: 'cad_cia_aberta.csv',
    storedPath: '/raw/previews/preview-1/cad_cia_aberta.csv',
    detectedType: 'CVM_COMPANIES',
    createdAt: CREATED_AT,
  });
}

describe('UPL-12 UploadPreview', () => {
  it('is still valid one millisecond before 24 hours', () => {
    expect(aPreview().isExpiredAt(new Date('2026-10-30T09:59:59.999Z'))).toBe(false);
  });

  it('expires at exactly 24 hours', () => {
    expect(aPreview().isExpiredAt(new Date('2026-10-30T10:00:00.000Z'))).toBe(true);
  });
});
