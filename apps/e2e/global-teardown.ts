import { rmSync } from 'node:fs';

/** Apaga o banco e os arquivos temporários criados em `playwright.config.ts`. */
export default function globalTeardown(): void {
  const directory = process.env.MF_E2E_DATA_DIR;
  if (directory) rmSync(directory, { recursive: true, force: true });
}
