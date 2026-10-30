import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

// O Vitest esvazia imports de CSS (inclusive `?raw`); o arquivo é lido do disco.
const globalsCss = readFileSync(resolve(import.meta.dirname, 'globals.css'), 'utf8');

/** Tabela "Theme: design system → shadcn variables" de `.claude/rules/frontend-react.md`. */
const DESIGN_SYSTEM_TOKENS: ReadonlyArray<readonly [variable: string, value: string]> = [
  ['--background', '#ffffff'],
  ['--foreground', '#0a0b0d'],
  ['--card', '#ffffff'],
  ['--popover', '#ffffff'],
  ['--primary', '#0052ff'],
  ['--primary-foreground', '#ffffff'],
  ['--secondary', '#eef0f3'],
  ['--muted', '#eef0f3'],
  ['--muted-foreground', '#7c828a'],
  ['--accent', '#f7f7f7'],
  ['--destructive', '#cf202f'],
  ['--border', '#dee1e6'],
  ['--input', '#dee1e6'],
  ['--ring', '#0052ff'],
  ['--success', '#05b169'],
  ['--warning', '#f4b000'],
  ['--radius', '12px'],
];

function rootVariables(css: string): ReadonlyMap<string, string> {
  const rootBlock = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
  const declarations = rootBlock.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g);
  return new Map([...declarations].map(([, name = '', value = '']) => [name, value.trim()]));
}

describe('WEB-04 globals.css theme', () => {
  it.each(DESIGN_SYSTEM_TOKENS)('sets %s to the design-system token %s on :root', (name, value) => {
    const variables = rootVariables(globalsCss);

    expect(variables.get(name)?.toLowerCase()).toBe(value);
  });
});
