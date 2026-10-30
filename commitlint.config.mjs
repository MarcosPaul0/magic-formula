/** AGENTS.md: Conventional Commits em pt-BR, escopo = app, pacote ou bounded context. */
const SCOPES = [
  'api',
  'web',
  'e2e',
  'shared-kernel',
  'contracts',
  'tsconfig',
  'eslint-config',
  'market-data',
  'screening',
  'portfolio',
  'review-calendar',
  'notifications',
  'performance',
  'identity',
  'backtesting',
  'deps',
  'ci',
  'docker',
  'repo',
  'docs',
];

export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [2, 'always', SCOPES],
    'scope-empty': [2, 'never'],
  },
};
