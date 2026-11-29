import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const directories: string[] = [];

/** Grava o arquivo com o nome pedido, porque os parsers citam o nome na mensagem de erro. */
export async function writeTempFile(name: string, content: Buffer | string): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'magic-formula-'));
  directories.push(directory);
  const path = join(directory, name);
  await writeFile(path, content);
  return path;
}

export async function removeTempFiles(): Promise<void> {
  const removals = directories.splice(0).map((path) => rm(path, { recursive: true, force: true }));
  await Promise.all(removals);
}
