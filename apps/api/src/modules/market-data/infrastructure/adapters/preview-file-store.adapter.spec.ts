import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { removeTempFiles, writeTempFile } from '../../../../../test/builders/temp-file.js';
import { PreviewFileStore } from './preview-file-store.adapter.js';

describe('PreviewFileStore', () => {
  let root: string;
  let store: PreviewFileStore;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'mf-previews-'));
    store = new PreviewFileStore(root);
  });

  afterEach(async () => {
    await removeTempFiles();
    await rm(root, { recursive: true, force: true });
  });

  it('keeps the original name and does not overwrite another preview of the same name', async () => {
    const first = await writeTempFile('upload-1', 'primeiro');
    const second = await writeTempFile('upload-2', 'segundo');

    const firstPath = await store.save('a', first, 'cad_cia_aberta.csv');
    const secondPath = await store.save('b', second, 'cad_cia_aberta.csv');

    if (!firstPath.ok || !secondPath.ok) throw new Error('não salvou');
    expect(basename(firstPath.value)).toBe('cad_cia_aberta.csv');
    expect(await readFile(firstPath.value, 'utf8')).toBe('primeiro');
    expect(await readFile(secondPath.value, 'utf8')).toBe('segundo');
  });

  it('UPL-09 rejects a file name that would leave the preview folder', async () => {
    const path = await writeTempFile('upload', 'x');

    const result = await store.save('a', path, '../fora.csv');

    expect(result.ok).toBe(false);
  });

  it('UPL-12 deletes the folder of the preview, and deleting again has no effect', async () => {
    const path = await writeTempFile('upload', 'x');
    await store.save('a', path, 'cad_cia_aberta.csv');

    await store.delete('a');
    await store.delete('a');

    expect(await readdir(root)).toEqual([]);
  });
});
