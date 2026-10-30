import path from 'node:path';

const LINTED_CODE = /^(apps|packages)\/.+\.(ts|tsx|js|mjs|cjs)$/;
// Fixtures de arquitetura violam as regras de propósito e o código gerado pelo shadcn CLI não é
// editado; ambos ficam fora do ESLint (como nos eslint.config.js dos workspaces).
const LINT_IGNORED =
  /\/test\/fixtures\/|^apps\/web\/src\/(?:components\/ui\/|hooks\/use-mobile\.ts$)/;

const quote = (files) => files.map((file) => JSON.stringify(file)).join(' ');

/**
 * Um único glob evita que dois comandos editem o mesmo arquivo em paralelo.
 * ESLint só roda em apps/ e packages/, onde cada workspace tem o próprio eslint.config.js
 * (lookup por arquivo); arquivos da raiz passam só pelo Prettier.
 */
export default {
  '*': (absoluteFiles) => {
    const linted = absoluteFiles.filter((file) => {
      const relative = path.relative(process.cwd(), file).split(path.sep).join('/');
      return LINTED_CODE.test(relative) && !LINT_IGNORED.test(relative);
    });
    const commands = [];
    if (linted.length > 0) {
      commands.push(
        `eslint --flag v10_config_lookup_from_file --fix --max-warnings 0 ${quote(linted)}`,
      );
    }
    commands.push(`prettier --write --ignore-unknown ${quote(absoluteFiles)}`);
    return commands;
  },
};
