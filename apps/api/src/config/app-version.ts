import { readFileSync } from 'node:fs';

import { z } from 'zod';

const PackageSchema = z.object({ version: z.string().min(1) });

// O mesmo caminho vale para src/config e dist/config: os dois ficam em apps/api.
const packageJson = readFileSync(new URL('../../package.json', import.meta.url), 'utf8');

/** DL-05: versão usada no `User-Agent`. */
export const APP_VERSION = PackageSchema.parse(JSON.parse(packageJson)).version;
