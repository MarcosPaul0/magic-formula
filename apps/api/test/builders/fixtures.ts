import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const FIXTURES = new URL('../fixtures/', import.meta.url);

/** Caminho de uma fixture real, relativo a `test/fixtures`. */
export function fixturePath(relativePath: string): string {
  return fileURLToPath(new URL(relativePath, FIXTURES));
}

/** Fixture em Latin-1, como no original, para testes que alteram uma linha. */
export async function readLatin1Fixture(relativePath: string): Promise<string> {
  return (await readFile(fixturePath(relativePath))).toString('latin1');
}
