import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

import { base } from './index.js';

const SNIPPET_FILE = 'snippet.ts';

async function lint(code: string): Promise<readonly (string | null)[]> {
  const eslint = new ESLint({
    cwd: import.meta.dirname,
    overrideConfigFile: true,
    overrideConfig: [
      ...base,
      {
        languageOptions: {
          parserOptions: {
            projectService: { allowDefaultProject: [SNIPPET_FILE] },
            tsconfigRootDir: import.meta.dirname,
          },
        },
      },
    ],
  });
  const [result] = await eslint.lintText(code, { filePath: SNIPPET_FILE });
  return (result?.messages ?? []).filter((message) => message.severity === 2).map((m) => m.ruleId);
}

describe('QUAL-02 base config forbids unsafe escapes', () => {
  it('reports an error for an explicit any', async () => {
    const errors = await lint('export const parse = (raw: any): string => String(raw);\n');

    expect(errors).toContain('@typescript-eslint/no-explicit-any');
  });

  it('reports an error for a non-null assertion', async () => {
    const errors = await lint(
      'export const first = (items: readonly string[]): string => items[0]!;\n',
    );

    expect(errors).toContain('@typescript-eslint/no-non-null-assertion');
  });

  it('reports an error for a @ts-ignore comment', async () => {
    const errors = await lint(
      '// @ts-ignore\nexport const total: number = Number("1");\n',
    );

    expect(errors).toContain('@typescript-eslint/ban-ts-comment');
  });

  it('accepts clean strict code', async () => {
    const errors = await lint(
      'export const first = (items: readonly string[]): string => items[0] ?? "";\n',
    );

    expect(errors).toEqual([]);
  });
});
