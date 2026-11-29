import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FileStorage } from './file-storage.js';

describe('FileStorage', () => {
  let directory: string;
  let root: string;
  let storage: FileStorage;

  const source = async (content: string, name = 'origem.tmp'): Promise<string> => {
    const path = join(directory, name);
    await writeFile(path, content);
    return path;
  };

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'mf-storage-'));
    root = join(directory, 'data', 'raw');
    storage = new FileStorage(root);
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it('moves the file into the root, creating it when missing, and returns the final path', async () => {
    const origin = await source('conteúdo');

    const result = await storage.save(origin, 'itr_cia_aberta_2026.zip');

    expect(result).toEqual({ ok: true, value: join(root, 'itr_cia_aberta_2026.zip') });
    expect(await readFile(join(root, 'itr_cia_aberta_2026.zip'), 'utf8')).toBe('conteúdo');
    expect(await readdir(directory)).toEqual(['data']);
  });

  it('replaces the previous file of the same name, leaving only the newest', async () => {
    await storage.save(await source('antigo'), 'cad_cia_aberta.csv');

    await storage.save(await source('novo'), 'cad_cia_aberta.csv');

    expect(await readFile(join(root, 'cad_cia_aberta.csv'), 'utf8')).toBe('novo');
    expect(await readdir(root)).toEqual(['cad_cia_aberta.csv']);
  });

  it('keeps files of different names', async () => {
    await storage.save(await source('a'), 'a.csv');

    await storage.save(await source('b'), 'b.csv');

    expect((await readdir(root)).sort()).toEqual(['a.csv', 'b.csv']);
  });

  it('keeps the file when it is saved over itself', async () => {
    const saved = await storage.save(await source('mesmo'), 'a.csv');
    if (!saved.ok) throw saved.error;

    const result = await storage.save(saved.value, 'a.csv');

    expect(result.ok).toBe(true);
    expect(await readFile(saved.value, 'utf8')).toBe('mesmo');
  });

  it('deletes a stored file', async () => {
    await storage.save(await source('a'), 'a.csv');

    const result = await storage.delete('a.csv');

    expect(result.ok).toBe(true);
    expect(await readdir(root)).toEqual([]);
  });

  it('accepts deleting a file that no longer exists', async () => {
    expect((await storage.delete('nunca-existiu.csv')).ok).toBe(true);
  });

  it.each(['../fora.csv', '..', '.', 'pasta/a.csv', '/etc/passwd', 'pasta\\a.csv', ''])(
    'refuses the name %j, which could leave the root',
    async (name) => {
      const origin = await source('x');

      const saved = await storage.save(origin, name);
      const deleted = await storage.delete(name);

      expect(saved).toMatchObject({ ok: false, error: { code: 'FILE_STORAGE_INVALID_NAME' } });
      expect(deleted).toMatchObject({ ok: false, error: { code: 'FILE_STORAGE_INVALID_NAME' } });
      expect(await readFile(origin, 'utf8')).toBe('x');
    },
  );
});
