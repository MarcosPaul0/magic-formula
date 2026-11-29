import { randomUUID } from 'node:crypto';
import { copyFile, mkdir, rename, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { err, ok, type Result } from '@mf/shared-kernel';

import { InvalidStoredFileNameError } from './invalid-stored-file-name.error.js';

const UNSAFE_NAME = /[/\\]|^\.{0,2}$/;

/** Guarda só o último arquivo de cada nome (decisão da spec para `data/raw/`). */
export class FileStorage {
  constructor(private readonly root: string) {}

  /** Copia e renomeia: a origem pode estar em outro disco e a troca no destino é atômica. */
  async save(
    sourcePath: string,
    fileName: string,
  ): Promise<Result<string, InvalidStoredFileNameError>> {
    if (UNSAFE_NAME.test(fileName)) return err(new InvalidStoredFileNameError(fileName));
    const target = join(this.root, fileName);
    if (resolve(sourcePath) === resolve(target)) return ok(target);
    await mkdir(this.root, { recursive: true });
    const partial = join(this.root, `.${randomUUID()}.partial`);
    try {
      await copyFile(sourcePath, partial);
      await rename(partial, target);
    } catch (error) {
      await rm(partial, { force: true });
      throw error;
    }
    await rm(sourcePath, { force: true });
    return ok(target);
  }

  async delete(fileName: string): Promise<Result<void, InvalidStoredFileNameError>> {
    if (UNSAFE_NAME.test(fileName)) return err(new InvalidStoredFileNameError(fileName));
    await rm(join(this.root, fileName), { force: true });
    return ok(undefined);
  }
}
