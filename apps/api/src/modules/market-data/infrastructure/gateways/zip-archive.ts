import type { Result } from '@mf/shared-kernel';

import { type ZipArchive, ZipReader } from '../../../../shared/infrastructure/files/zip-reader.js';

/** Abre o ZIP só durante `use`: o arquivo é sempre fechado, mesmo depois de um erro. */
export async function withZipArchive<T>(
  path: string,
  use: (archive: ZipArchive) => Promise<Result<T>>,
): Promise<Result<T>> {
  const opened = await new ZipReader().open(path);
  if (!opened.ok) return opened;
  try {
    return await use(opened.value);
  } finally {
    opened.value.close();
  }
}
