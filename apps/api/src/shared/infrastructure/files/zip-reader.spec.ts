import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateRawSync } from 'node:zlib';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { buildZip, type ZipEntrySpec } from '../../../../test/builders/zip-file.builder.js';
import { ZipReadError } from './zip-read.error.js';
import { DEFAULT_ZIP_LIMITS, type ZipArchive, ZipReader } from './zip-reader.js';

const FIXTURES = new URL('../../../../test/fixtures/', import.meta.url);
const LOOSE_LIMITS = { maxTotalUncompressedBytes: 10_000_000, maxEntryCompressionRatio: 1_000_000 };

interface DrainOutcome {
  readonly content: Buffer;
  readonly error: unknown;
}

async function drain(stream: AsyncIterable<Buffer>): Promise<DrainOutcome> {
  const chunks: Buffer[] = [];
  try {
    for await (const chunk of stream) chunks.push(chunk);
    return { content: Buffer.concat(chunks), error: undefined };
  } catch (error) {
    return { content: Buffer.concat(chunks), error };
  }
}

describe('ZipReader', () => {
  let directory: string;
  const archives: ZipArchive[] = [];

  const write = async (content: Buffer): Promise<string> => {
    const path = join(directory, 'sample.zip');
    await writeFile(path, content);
    return path;
  };

  const openZip = async (entries: readonly ZipEntrySpec[], reader = new ZipReader(LOOSE_LIMITS)) =>
    reader.open(await write(buildZip(entries)));

  const openValid = async (
    entries: readonly ZipEntrySpec[],
    reader = new ZipReader(LOOSE_LIMITS),
  ): Promise<ZipArchive> => {
    const result = await openZip(entries, reader);
    if (!result.ok) throw result.error;
    archives.push(result.value);
    return result.value;
  };

  const openDamaged = async (zip: Buffer): Promise<ZipArchive> => {
    const opened = await new ZipReader(LOOSE_LIMITS).open(await write(zip));
    if (!opened.ok) throw opened.error;
    archives.push(opened.value);
    return opened.value;
  };

  const readEntry = async (archive: ZipArchive, name: string): Promise<DrainOutcome> => {
    const stream = await archive.openEntry(name);
    if (!stream.ok) throw stream.error;
    return drain(stream.value);
  };

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'mf-zip-'));
  });

  afterEach(async () => {
    for (const archive of archives.splice(0)) archive.close();
    await rm(directory, { recursive: true, force: true });
  });

  describe('reading', () => {
    it('lists the entries and streams the content of each one', async () => {
      const archive = await openValid([
        { name: 'a.csv', data: Buffer.from('primeiro') },
        { name: 'pasta/b.csv', data: Buffer.from('segundo'), isStored: true },
      ]);

      expect(archive.entries().map((entry) => entry.name)).toEqual(['a.csv', 'pasta/b.csv']);
      expect((await readEntry(archive, 'a.csv')).content.toString()).toBe('primeiro');
      expect((await readEntry(archive, 'pasta/b.csv')).content.toString()).toBe('segundo');
    });

    it('does not list directory entries as files', async () => {
      const archive = await openValid([
        { name: 'pasta/', data: Buffer.alloc(0), isStored: true },
        { name: 'pasta/a.csv', data: Buffer.from('x') },
      ]);

      expect(archive.entries().map((entry) => entry.name)).toEqual(['pasta/a.csv']);
    });

    it('returns ZIP_ENTRY_NOT_FOUND naming the entry that is missing', async () => {
      const archive = await openValid([{ name: 'a.csv', data: Buffer.from('x') }]);

      const result = await archive.openEntry('b.csv');

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('ZIP_ENTRY_NOT_FOUND');
      expect(result.error.message).toContain('b.csv');
    });

    it.each([
      'cvm/fca_cia_aberta_2026.zip',
      'cvm/itr_cia_aberta_2026.zip',
      'cvm/dfp_cia_aberta_2025.zip',
      'b3/COTAHIST_D27102026.ZIP',
      'b3/ClassifSetorial.zip',
    ])('reads every entry of the real fixture %s under the default limits', async (fixture) => {
      const result = await new ZipReader().open(new URL(fixture, FIXTURES).pathname);

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      archives.push(result.value);
      expect(result.value.entries().length).toBeGreaterThan(0);
      for (const entry of result.value.entries()) {
        const outcome = await readEntry(result.value, entry.name);
        expect(outcome.error).toBeUndefined();
        expect(outcome.content.length).toBe(entry.uncompressedSize);
      }
    });

    it('decodes the accented name of the real sector spreadsheet', async () => {
      const result = await new ZipReader().open(
        new URL('b3/ClassifSetorial.zip', FIXTURES).pathname,
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      archives.push(result.value);
      expect(result.value.entries()[0]?.name.normalize('NFC')).toBe(
        'Relatório_Geral_05_09_2025 (português).xlsx',
      );
    });
  });

  describe('UPL-07 corrupted zip', () => {
    it('returns ZIP_CORRUPTED for a file that is not a zip', async () => {
      const result = await new ZipReader().open(
        await write(Buffer.from('não sou um zip'.repeat(50))),
      );

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('ZIP_CORRUPTED');
      expect(result.error.message).toContain('sample.zip');
    });

    it('returns ZIP_CORRUPTED for a real fixture cut in half', async () => {
      const whole = await readFile(new URL('cvm/fca_cia_aberta_2026.zip', FIXTURES));

      const result = await new ZipReader().open(await write(whole.subarray(0, whole.length / 2)));

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('ZIP_CORRUPTED');
    });

    it('fails the stream with ZIP_CORRUPTED when the compressed data is damaged', async () => {
      const noise = Buffer.from(Array.from({ length: 2_000 }, (_, index) => (index * index) % 251));
      const damaged = buildZip([{ name: 'a.csv', data: noise }]);
      damaged.fill(0xff, 30 + 'a.csv'.length, 30 + 'a.csv'.length + 20);
      const opened = await new ZipReader(LOOSE_LIMITS).open(await write(damaged));
      if (!opened.ok) throw opened.error;
      archives.push(opened.value);

      const outcome = await readEntry(opened.value, 'a.csv');

      expect(outcome.error).toBeInstanceOf(ZipReadError);
      expect(outcome.error).toMatchObject({ code: 'ZIP_CORRUPTED' });
    });

    const flipByteOfStoredEntry = (zip: Buffer, entryName: string, position: number): Buffer => {
      const damaged = Buffer.from(zip);
      const offset = 30 + Buffer.byteLength(entryName) + position;
      damaged.writeUInt8((damaged.readUInt8(offset) ^ 0x01) & 0xff, offset);
      return damaged;
    };

    it('fails the stream with ZIP_CORRUPTED when one byte of a stored entry is flipped', async () => {
      const zip = buildZip([{ name: 'a.csv', data: Buffer.from('46.16;WEGE3'), isStored: true }]);
      const archive = await openDamaged(flipByteOfStoredEntry(zip, 'a.csv', 1));

      const outcome = await readEntry(archive, 'a.csv');

      expect(outcome.error).toBeInstanceOf(ZipReadError);
      expect(outcome.error).toMatchObject({ code: 'ZIP_CORRUPTED' });
      expect(String(outcome.error)).toContain('"a.csv"');
    });

    it('fails with ZIP_CORRUPTED when a real fixture entry has one byte flipped', async () => {
      const fixture = await new ZipReader().open(
        new URL('b3/COTAHIST_D27102026.ZIP', FIXTURES).pathname,
      );
      if (!fixture.ok) throw fixture.error;
      archives.push(fixture.value);
      const name = fixture.value.entries()[0]?.name ?? '';
      const { content } = await readEntry(fixture.value, name);
      const zip = buildZip([{ name, data: content, isStored: true }]);
      const archive = await openDamaged(flipByteOfStoredEntry(zip, name, content.length - 300));

      const outcome = await readEntry(archive, name);

      expect(outcome.error).toMatchObject({ code: 'ZIP_CORRUPTED' });
    });

    it.each([
      ['more', 5],
      ['fewer', 2],
    ])(
      'fails with ZIP_CORRUPTED when the header declares %s bytes than it holds',
      async (_c, size) => {
        const archive = await openDamaged(
          buildZip([{ name: 'a.csv', data: Buffer.from('abc'), declaredUncompressedSize: size }]),
        );

        const outcome = await readEntry(archive, 'a.csv');

        expect(outcome.error).toMatchObject({ code: 'ZIP_CORRUPTED' });
      },
    );

    it('fails with ZIP_CORRUPTED when the stored CRC-32 is wrong', async () => {
      const archive = await openDamaged(
        buildZip([{ name: 'a.csv', data: Buffer.from('abc'), declaredCrc32: 0x12345678 }]),
      );

      const outcome = await readEntry(archive, 'a.csv');

      expect(outcome.error).toMatchObject({ code: 'ZIP_CORRUPTED' });
    });

    it('throws for a missing file, which is a bug and not a bad upload', async () => {
      const opening = new ZipReader().open(join(directory, 'inexistente.zip'));

      await expect(opening).rejects.toMatchObject({ code: 'ENOENT' });
    });
  });

  describe('UPL-09 entry path escaping the target', () => {
    it.each([
      ['a parent segment at the start', '../evil.csv', '../evil.csv'],
      ['a parent segment in the middle', 'pasta/../../evil.csv', 'pasta/../../evil.csv'],
      ['a POSIX absolute path', '/etc/passwd', '/etc/passwd'],
      ['a Windows absolute path', 'C:/Windows/evil.csv', 'C:/Windows/evil.csv'],
      ['a Windows parent segment, normalized by yauzl', '..\\evil.csv', '../evil.csv'],
    ])('rejects the whole file for %s', async (_case, name, shownName) => {
      const result = await openZip([
        { name: 'ok.csv', data: Buffer.from('x') },
        { name, data: Buffer.from('x') },
      ]);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('ZIP_UNSAFE_PATH');
      expect(result.error.message).toContain(shownName);
    });

    it('accepts a name that only looks like a parent segment', async () => {
      const archive = await openValid([{ name: 'pasta/a..b.csv', data: Buffer.from('x') }]);

      expect(archive.entries().map((entry) => entry.name)).toEqual(['pasta/a..b.csv']);
    });
  });

  describe('UPL-10 zip bomb', () => {
    const zeros = Buffer.alloc(100_000);
    const compressedLength = deflateRawSync(zeros).length;

    it('defaults to 2 GB uncompressed and 200:1 per entry', () => {
      expect(DEFAULT_ZIP_LIMITS).toEqual({
        maxTotalUncompressedBytes: 2 * 1024 ** 3,
        maxEntryCompressionRatio: 200,
      });
    });

    it('rejects at open when the declared total exceeds the limit', async () => {
      const reader = new ZipReader({ ...LOOSE_LIMITS, maxTotalUncompressedBytes: 150 });

      const result = await openZip(
        [
          { name: 'a.csv', data: Buffer.alloc(100, 1), isStored: true },
          { name: 'b.csv', data: Buffer.alloc(100, 2), isStored: true },
        ],
        reader,
      );

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('ZIP_BOMB');
    });

    it('accepts a total exactly at the limit', async () => {
      const reader = new ZipReader({ ...LOOSE_LIMITS, maxTotalUncompressedBytes: 200 });

      const archive = await openValid(
        [
          { name: 'a.csv', data: Buffer.alloc(100, 1), isStored: true },
          { name: 'b.csv', data: Buffer.alloc(100, 2), isStored: true },
        ],
        reader,
      );

      expect((await readEntry(archive, 'a.csv')).error).toBeUndefined();
      expect((await readEntry(archive, 'b.csv')).error).toBeUndefined();
    });

    it('rejects at open when an entry declares a ratio above the limit', async () => {
      const reader = new ZipReader({ ...LOOSE_LIMITS, maxEntryCompressionRatio: 200 });

      const result = await openZip([{ name: 'bomb.csv', data: zeros }], reader);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('ZIP_BOMB');
      expect(result.error.message).toContain('bomb.csv');
    });

    it('accepts an entry exactly at the ratio limit', async () => {
      const reader = new ZipReader({
        ...LOOSE_LIMITS,
        maxEntryCompressionRatio: zeros.length / compressedLength,
      });

      const archive = await openValid([{ name: 'a.csv', data: zeros }], reader);

      expect((await readEntry(archive, 'a.csv')).content.length).toBe(zeros.length);
    });

    it('stops reading when the real bytes break the ratio behind a lying header', async () => {
      const reader = new ZipReader({ ...LOOSE_LIMITS, maxEntryCompressionRatio: 200 });
      const huge = Buffer.alloc(5_000_000);
      const archive = await openValid(
        [{ name: 'bomb.csv', data: huge, declaredUncompressedSize: 1 }],
        reader,
      );

      const outcome = await readEntry(archive, 'bomb.csv');

      expect(outcome.error).toBeInstanceOf(ZipReadError);
      expect(outcome.error).toMatchObject({ code: 'ZIP_BOMB' });
      expect(outcome.content.length).toBeLessThan(huge.length);
    });

    it('stops reading when the real bytes break the total behind lying headers', async () => {
      const reader = new ZipReader({
        maxTotalUncompressedBytes: 1_000_000,
        maxEntryCompressionRatio: 1_000_000,
      });
      const huge = Buffer.alloc(5_000_000);
      const archive = await openValid(
        [
          { name: 'a.csv', data: Buffer.alloc(600_000) },
          { name: 'b.csv', data: huge, declaredUncompressedSize: 1 },
        ],
        reader,
      );

      const first = await readEntry(archive, 'a.csv');
      const second = await readEntry(archive, 'b.csv');

      expect(first.error).toBeUndefined();
      expect(second.error).toMatchObject({ code: 'ZIP_BOMB' });
      expect(first.content.length + second.content.length).toBeLessThan(1_100_000);
    });
  });
});
