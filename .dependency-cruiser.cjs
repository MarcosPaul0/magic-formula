/**
 * Regras de dependência de `.claude/rules/architecture.md` (ARCH-01..07, DB-04, MONO-05).
 *
 * Os caminhos não são ancorados na raiz (`(?:^|/)src/modules/...`) para que as mesmas regras
 * valham nas fixtures de `apps/api/test/fixtures/architecture/`, que espelham a árvore real.
 * Pacotes do workspace resolvem para `packages/<pacote>/dist/` e os do npm para
 * `node_modules/.pnpm/.../node_modules/<pacote>/`; sem resolução, o caminho é o próprio nome.
 */

const ANY = '(?:^|/)';
const MODULE = `${ANY}src/modules/`;
const SPEC_FILE = '\\.(?:spec|int-spec|test)\\.tsx?$';

const NESTJS = `${ANY}@nestjs/|^@nestjs/`;
const PRISMA_CLIENT = `${ANY}@prisma/|^@prisma/|${ANY}prisma/generated/`;
const ZOD = `${ANY}node_modules/zod/|^zod(?:/|$)`;
const CONTRACTS = `${ANY}packages/contracts/|^@mf/contracts(?:/|$)`;
const SHARED_KERNEL = `${ANY}packages/shared-kernel/|^@mf/shared-kernel(?:/|$)`;
const DECIMAL_JS = `${ANY}node_modules/decimal\\.js/|^decimal\\.js$`;

const DOMAIN = `${MODULE}[^/]+/domain/`;
const APPLICATION = `${MODULE}[^/]+/application/`;
const CORE_LAYERS = `${MODULE}[^/]+/(?:domain|application)/`;
const API_INFRASTRUCTURE = `${ANY}src/(?:modules/[^/]+|shared)/infrastructure/`;
const API_PRESENTATION = `${ANY}src/(?:modules/[^/]+|shared)/presentation/`;
const API_OUTSIDE_CORE = `${ANY}src/(?:modules/[^/]+/(?:infrastructure|presentation)|shared|config)/`;
const WEB = `${ANY}apps/web/`;
const API = `${ANY}apps/api/`;

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    // ARCH-02 / ARCH-03: domain e application são TypeScript puro.
    {
      name: 'core-layers-not-to-nestjs',
      comment: 'domain e application não importam @nestjs/* (architecture.md).',
      severity: 'error',
      from: { path: CORE_LAYERS },
      to: { path: NESTJS },
    },
    {
      name: 'core-layers-not-to-prisma',
      comment: 'domain e application não importam @prisma/* nem o client gerado.',
      severity: 'error',
      from: { path: CORE_LAYERS },
      to: { path: PRISMA_CLIENT },
    },
    {
      name: 'core-layers-not-to-zod',
      comment: 'domain e application não importam zod; validação fica na presentation.',
      severity: 'error',
      from: { path: CORE_LAYERS },
      to: { path: ZOD },
    },
    {
      name: 'core-layers-not-to-contracts',
      comment: 'domain e application não conhecem os DTOs HTTP de @mf/contracts.',
      severity: 'error',
      from: { path: CORE_LAYERS },
      to: { path: CONTRACTS },
    },
    {
      name: 'core-layers-not-to-node-builtins',
      comment: 'domain e application não fazem I/O: nada de node:fs, node:http etc.',
      severity: 'error',
      from: { path: CORE_LAYERS },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'domain-only-own-domain-and-kernel',
      comment: 'domain só importa o próprio domain, @mf/shared-kernel e decimal.js.',
      severity: 'error',
      from: { path: `${MODULE}([^/]+)/domain/`, pathNot: SPEC_FILE },
      to: { pathNot: [`${MODULE}$1/domain/`, SHARED_KERNEL, DECIMAL_JS] },
    },
    {
      name: 'application-only-domain-and-kernel',
      comment:
        'application só importa o próprio contexto (domain/application) e @mf/shared-kernel.',
      severity: 'error',
      from: { path: `${MODULE}([^/]+)/application/`, pathNot: SPEC_FILE },
      to: { pathNot: [`${MODULE}$1/(?:domain|application)/`, SHARED_KERNEL] },
    },

    // ARCH-04: as dependências apontam para dentro.
    {
      name: 'domain-not-to-outer-layers',
      comment: 'domain não importa application, infrastructure, presentation, shared nem config.',
      severity: 'error',
      from: { path: DOMAIN },
      to: { path: `${APPLICATION}|${API_OUTSIDE_CORE}` },
    },
    {
      name: 'application-not-to-outer-layers',
      comment: 'application não importa infrastructure, presentation, shared nem config.',
      severity: 'error',
      from: { path: APPLICATION },
      to: { path: API_OUTSIDE_CORE },
    },
    {
      name: 'infrastructure-not-to-presentation',
      comment: 'infrastructure não importa presentation.',
      severity: 'error',
      from: { path: API_INFRASTRUCTURE },
      to: { path: API_PRESENTATION },
    },
    {
      name: 'presentation-not-to-infrastructure',
      comment: 'presentation recebe a infrastructure só por injeção de dependência.',
      severity: 'error',
      from: { path: API_PRESENTATION },
      to: { path: API_INFRASTRUCTURE },
    },
    {
      name: 'presentation-not-to-domain',
      comment: 'presentation usa read models e presenters; do domain, só os tipos de erro.',
      severity: 'error',
      from: { path: `${MODULE}[^/]+/presentation/` },
      to: { path: DOMAIN, pathNot: `${DOMAIN}errors/` },
    },

    // ARCH-05: contextos se falam só pelo index.ts, consumido em infrastructure/adapters.
    {
      name: 'cross-context-only-via-index',
      comment: 'De outro contexto, só modules/<outro>/index.ts é importável.',
      severity: 'error',
      from: { path: `${MODULE}([^/]+)/` },
      to: {
        path: MODULE,
        pathNot: [`${MODULE}$1/`, `${MODULE}[^/]+/index\\.ts$`],
      },
    },
    {
      name: 'cross-context-only-from-adapters',
      comment:
        'O index.ts de outro contexto só é importado em infrastructure/adapters (ACL) e no <context>.module.ts (composição do Nest).',
      severity: 'error',
      from: {
        path: `${MODULE}([^/]+)/`,
        pathNot: [`${MODULE}[^/]+/infrastructure/adapters/`, `${MODULE}[^/]+/[^/]+\\.module\\.ts$`],
      },
      to: { path: `${MODULE}[^/]+/index\\.ts$`, pathNot: `${MODULE}$1/` },
    },

    // DB-04: o client do Prisma fica confinado à persistência.
    {
      name: 'prisma-client-only-in-persistence',
      comment: '@prisma/* só em infrastructure/persistence ou shared/infrastructure/prisma.',
      severity: 'error',
      from: {
        pathNot: `${MODULE}[^/]+/infrastructure/persistence/|${ANY}src/shared/infrastructure/prisma/`,
      },
      to: { path: PRISMA_CLIENT },
    },

    // ARCH-06 / MONO-05: web e api não se importam; features isoladas; ui não conhece features.
    {
      name: 'web-not-to-api',
      comment: 'apps/web nunca importa apps/api; o que for comum vai para packages/.',
      severity: 'error',
      from: { path: WEB },
      to: { path: API, pathNot: WEB },
    },
    {
      name: 'api-not-to-web',
      comment: 'apps/api nunca importa apps/web; o que for comum vai para packages/.',
      severity: 'error',
      from: { path: API, pathNot: WEB },
      to: { path: WEB },
    },
    {
      name: 'web-feature-not-to-other-feature',
      comment: 'features/A não importa features/B; o comum vai para components/common ou lib.',
      severity: 'error',
      from: { path: `${WEB}src/features/([^/]+)/` },
      to: { path: `${WEB}src/features/`, pathNot: `${WEB}src/features/$1/` },
    },
    {
      name: 'web-ui-not-to-features',
      comment: 'components/ui (gerado pelo shadcn) não importa features.',
      severity: 'error',
      from: { path: `${WEB}src/components/ui/` },
      to: { path: `${WEB}src/features/` },
    },

    // ARCH-07: dependências permitidas dos pacotes.
    {
      name: 'shared-kernel-not-to-other-packages',
      comment: '@mf/shared-kernel não depende de outro pacote do monorepo.',
      severity: 'error',
      from: { path: `${ANY}packages/shared-kernel/src/` },
      to: {
        path: `${ANY}packages/(?!shared-kernel/)[^/]+/|^@mf/(?!shared-kernel(?:/|$))`,
      },
    },
    {
      name: 'contracts-only-zod',
      comment: '@mf/contracts depende só de zod.',
      severity: 'error',
      from: { path: `${ANY}packages/contracts/src/`, pathNot: SPEC_FILE },
      to: { pathNot: [`${ANY}packages/contracts/src/`, ZOD] },
    },
  ],
  options: {
    // Excluir remove também as arestas; por isso node_modules, dist e o client gerado não são
    // excluídos, só não são seguidos.
    exclude: { path: `${ANY}(?:test/fixtures|coverage|\\.turbo)/` },
    doNotFollow: { path: [`${ANY}node_modules/`, `${ANY}dist/`, `${ANY}generated/`] },
    tsPreCompilationDeps: true,
    moduleSystems: ['es6', 'cjs'],
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
  },
};
