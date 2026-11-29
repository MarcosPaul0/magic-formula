import { UploadPreview } from '../../src/modules/market-data/domain/model/upload-preview.entity.js';

/** Prévia criada dois dias antes das datas usadas nos testes: já expirada (UPL-12). */
export function anExpiredUploadPreview(id: string): UploadPreview {
  return UploadPreview.of({
    id,
    fileName: 'cad_cia_aberta.csv',
    storedPath: `/previews/${id}/cad_cia_aberta.csv`,
    detectedType: 'CVM_COMPANIES',
    createdAt: new Date('2026-10-26T12:00:00.000Z'),
  });
}
