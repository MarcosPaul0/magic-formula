import { basename } from 'node:path';
import { pipeline, type Readable, Transform, type TransformCallback } from 'node:stream';
import { crc32 } from 'node:zlib';

import yauzl, { type Entry, type ZipFile } from 'yauzl';

import { err, ok, type Result } from '@mf/shared-kernel';

import { ZipReadError } from './zip-read.error.js';

export interface ZipLimits {
  readonly maxTotalUncompressedBytes: number;
  readonly maxEntryCompressionRatio: number;
}

/** UPL-10 (RNF-SEG-03). */
export const DEFAULT_ZIP_LIMITS: ZipLimits = {
  maxTotalUncompressedBytes: 2 * 1024 ** 3,
  maxEntryCompressionRatio: 200,
};

export interface ZipEntryInfo {
  readonly name: string;
  readonly compressedSize: number;
  readonly uncompressedSize: number;
}

// Workaround: o yauzl valida o nome ao ler o diretório central e só informa o motivo no texto.
const UNSAFE_PATH_ERROR =
  /^(?:absolute path|invalid relative path|invalid characters in fileName): (.*)$/s;

function totalLimitReason(limits: ZipLimits): string {
  return `descompactado, passa do limite de ${String(limits.maxTotalUncompressedBytes)} bytes`;
}

function ratioLimitReason(limits: ZipLimits, entryName: string): string {
  return `a entrada "${entryName}" passa da taxa de compressão de ${String(limits.maxEntryCompressionRatio)}:1`;
}

function isSystemError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && 'syscall' in error;
}

function toZipError(error: Error, fileName: string): ZipReadError {
  const unsafePath = UNSAFE_PATH_ERROR.exec(error.message);
  if (unsafePath) return ZipReadError.unsafePath(fileName, unsafePath[1] ?? '');
  return ZipReadError.corrupted(fileName);
}

function openFile(path: string): Promise<ZipFile> {
  return new Promise((resolve, reject) => {
    // validateEntrySizes desligado: `ZipArchive` confere os bytes reais, e o limite de UPL-10 precisa
    // falhar como `ZIP_BOMB` antes do erro genérico que o yauzl daria ao passar do tamanho declarado.
    const options = { lazyEntries: true, autoClose: false, validateEntrySizes: false };
    yauzl.open(path, options, (error, zipFile) => {
      if (error) reject(error);
      else resolve(zipFile);
    });
  });
}

function readAllEntries(zipFile: ZipFile): Promise<readonly Entry[]> {
  return new Promise((resolve, reject) => {
    const entries: Entry[] = [];
    zipFile.on('entry', (entry: Entry) => {
      entries.push(entry);
      zipFile.readEntry();
    });
    zipFile.once('end', () => {
      resolve(entries);
    });
    zipFile.once('error', reject);
    zipFile.readEntry();
  });
}

/** UPL-07, UPL-09 e UPL-10: lê em streaming e confere os bytes reais com os cabeçalhos do ZIP. */
export class ZipReader {
  constructor(private readonly limits: ZipLimits = DEFAULT_ZIP_LIMITS) {}

  async open(path: string): Promise<Result<ZipArchive, ZipReadError>> {
    const fileName = basename(path);
    let zipFile: ZipFile | undefined;
    try {
      zipFile = await openFile(path);
      const entries = await readAllEntries(zipFile);
      const rejection = this.findDeclaredBomb(fileName, entries);
      if (!rejection) return ok(new ZipArchive(fileName, zipFile, entries, this.limits));
      zipFile.close();
      return err(rejection);
    } catch (error) {
      zipFile?.close();
      if (!(error instanceof Error) || isSystemError(error)) throw error;
      return err(toZipError(error, fileName));
    }
  }

  private findDeclaredBomb(fileName: string, entries: readonly Entry[]): ZipReadError | undefined {
    const total = entries.reduce((sum, entry) => sum + entry.uncompressedSize, 0);
    if (total > this.limits.maxTotalUncompressedBytes) {
      return ZipReadError.bomb(fileName, totalLimitReason(this.limits));
    }
    const bomb = entries.find(
      (entry) =>
        entry.uncompressedSize > entry.compressedSize * this.limits.maxEntryCompressionRatio,
    );
    return bomb && ZipReadError.bomb(fileName, ratioLimitReason(this.limits, bomb.fileName));
  }
}

export class ZipArchive {
  private totalBytesRead = 0;

  constructor(
    private readonly fileName: string,
    private readonly zipFile: ZipFile,
    private readonly zipEntries: readonly Entry[],
    private readonly limits: ZipLimits,
  ) {}

  entries(): readonly ZipEntryInfo[] {
    return this.zipEntries
      .filter((entry) => !entry.fileName.endsWith('/'))
      .map((entry) => ({
        name: entry.fileName,
        compressedSize: entry.compressedSize,
        uncompressedSize: entry.uncompressedSize,
      }));
  }

  /**
   * A stream falha com `ZipReadError`: `ZIP_BOMB` ao passar de um limite, ou `ZIP_CORRUPTED` no fim
   * da entrada se o CRC-32 ou o tamanho reais não baterem. Quem para antes do fim não confere nada.
   */
  async openEntry(name: string): Promise<Result<Readable, ZipReadError>> {
    const entry = this.zipEntries.find((candidate) => candidate.fileName === name);
    if (!entry) return err(ZipReadError.entryNotFound(this.fileName, name));
    return new Promise((resolve) => {
      this.zipFile.openReadStream(entry, (error, source) => {
        if (error) resolve(err(ZipReadError.corrupted(this.fileName)));
        else resolve(ok(this.guard(source, entry)));
      });
    });
  }

  close(): void {
    this.zipFile.close();
  }

  private guard(source: Readable, entry: Entry): Readable {
    const guarded = this.countingStream(entry);
    source.once('error', () => {
      guarded.destroy(ZipReadError.corrupted(this.fileName));
    });
    pipeline(source, guarded, () => {
      // O erro chega a quem lê pela própria `guarded`.
    });
    return guarded;
  }

  private countingStream(entry: Entry): Transform {
    let entryBytes = 0;
    let checksum = 0;
    return new Transform({
      transform: (chunk: Buffer, _encoding, callback: TransformCallback) => {
        entryBytes += chunk.length;
        this.totalBytesRead += chunk.length;
        checksum = crc32(chunk, checksum);
        callback(this.limitBreach(entry, entryBytes), chunk);
      },
      flush: (callback: TransformCallback) => {
        const isIntact = checksum === entry.crc32 && entryBytes === entry.uncompressedSize;
        callback(isIntact ? null : ZipReadError.damagedEntry(this.fileName, entry.fileName));
      },
    });
  }

  private limitBreach(entry: Entry, entryBytes: number): ZipReadError | null {
    if (entryBytes > entry.compressedSize * this.limits.maxEntryCompressionRatio) {
      return ZipReadError.bomb(this.fileName, ratioLimitReason(this.limits, entry.fileName));
    }
    if (this.totalBytesRead > this.limits.maxTotalUncompressedBytes) {
      return ZipReadError.bomb(this.fileName, totalLimitReason(this.limits));
    }
    return null;
  }
}
