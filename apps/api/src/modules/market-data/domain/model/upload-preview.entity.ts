import { Entity } from '@mf/shared-kernel';

import type { ImportSource } from '../value-objects/import-source.vo.js';

/** UPL-12: prévia não confirmada em 24 horas expira. */
const PREVIEW_LIFETIME_MS = 24 * 60 * 60 * 1000;

export interface UploadPreviewProps {
  readonly id: string;
  /** Nome original do arquivo, mostrado na tela e gravado na importação. */
  readonly fileName: string;
  readonly storedPath: string;
  readonly detectedType: ImportSource;
  readonly createdAt: Date;
}

/** Arquivo enviado que espera confirmação; não grava dado de negócio (UPL-03). */
export class UploadPreview extends Entity<string> {
  private constructor(private readonly props: UploadPreviewProps) {
    super(props.id);
  }

  static of(props: UploadPreviewProps): UploadPreview {
    return new UploadPreview(props);
  }

  isExpiredAt(instant: Date): boolean {
    return instant.getTime() - this.props.createdAt.getTime() >= PREVIEW_LIFETIME_MS;
  }

  get fileName(): string {
    return this.props.fileName;
  }

  get storedPath(): string {
    return this.props.storedPath;
  }

  get detectedType(): ImportSource {
    return this.props.detectedType;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }
}
