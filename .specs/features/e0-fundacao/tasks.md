# E0 — Fundação do projeto Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/e0-fundacao/design.md`
**Status**: Approved
**Approved**: 2026-10-28 - user: "aprovado"
**Mutations**: 3
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm depcruise`

---

## Test Coverage Matrix

> Generated from project guidelines and spec - confirm before Execute. Guidelines found: `AGENTS.md`, `.claude/rules/testing.md`, `.claude/rules/patterns.md`, `docs/requisitos/05-requisitos-nao-funcionais.md` (RNF-QUA-01). Repo has no tests yet.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| `@mf/shared-kernel` | unit | ≥ 90% linhas e branches; 1:1 com KERN-*; sem mocks | `packages/shared-kernel/src/**/*.spec.ts` | `pnpm --filter @mf/shared-kernel test` |
| `@mf/contracts` | unit | Aceita o válido e rejeita o inválido de cada schema | `packages/contracts/src/**/*.spec.ts` | `pnpm --filter @mf/contracts test` |
| `@mf/eslint-config` | unit | Cada regra proibida de QUAL-02 reprova | `packages/eslint-config/src/*.spec.ts` | `pnpm --filter @mf/eslint-config test` |
| API config / clock / publisher / pipe / filter (classes puras) | unit | Todos os ramos dos critérios API-* | `apps/api/src/**/*.spec.ts` | `pnpm --filter api test` |
| API HTTP, Prisma, UoW, serve-static, regras de arquitetura | integration | Feliz + erro de cada critério; SQLite temporário | `apps/api/test/integration/*.int-spec.ts` | `pnpm --filter api test:int` |
| Fakes de teste | unit | Comportamento do contrato da porta | `apps/api/test/fakes/*.spec.ts` | `pnpm --filter api test` |
| Web componentes | unit (component) | Texto, papéis ARIA e navegação | `apps/web/src/**/*.test.tsx` | `pnpm --filter web test` |
| Fluxo na web real | e2e | WEB-01..08, MONO-04 | `apps/e2e/tests/*.e2e.ts` | `pnpm --filter e2e test` |
| Config de repo (package.json, turbo, tsconfig, prettier, hooks, Docker, CI, README) | none | Gate de build + proof por comando | - | build gate |

## Gate Check Commands

> Generated from the design - confirm before Execute.

| Gate Level | When to Use | Command |
| --- | --- | --- |
| Quick | Tarefas só com testes unitários | `pnpm turbo test --filter <pacote>` |
| Full | Tarefas com integração ou e2e | `pnpm test && pnpm --filter api test:int` (+ `pnpm --filter e2e test` a partir da T33) |
| Build | Tarefas de config e fim de fase | `pnpm build && pnpm typecheck && pnpm lint && pnpm depcruise` (depcruise a partir da T27) |

---

## Execution Plan

Pré-requisito do usuário antes da T2: `nvm install 24 && nvm use 24`.

### Phase 1: Repositório e ferramentas

```
T1 → T2 → T3 → T4 → T5 → T6
```

### Phase 2: Shared kernel

```
T7 → T8 → T9 → T10 → T11 → T12 → T13
```

### Phase 3: Contratos e infraestrutura da API

```
T14 → T15 → T16 → T17 → T18 → T19 → T20 → T21
```

### Phase 4: Aplicação Nest e arquitetura

```
T22 → T23 → T24 → T25 → T26 → T27
```

### Phase 5: Web

```
T28 → T29 → T30 → T31 → T32
```

### Phase 6: E2E e entrega

```
T33 → T34 → T35 → T36
```

---

## Task Breakdown

### T1: Inicializar git e `.gitignore`

**What**: `git init -b main`, `.gitignore` (PDF, `.env*` exceto `.env.example`, `data/`, `node_modules`, `dist`, `coverage`, relatórios Playwright, `generated/`), commit inicial com docs e `.claude`; criar branch `chore/e0-fundacao`.
**Where**: `.gitignore`
**Depends on**: None
**Reuses**: -
**Requirement**: QUAL-09

**Done when**:

- [x] `git check-ignore` confirma PDF, `.env`, `.env.local`, `data/app.db` ignorados e `.env.example` não
- [x] `git ls-files` não contém `docs/magic-formula.pdf`

**Tests**: none
**Gate**: build
**Commit**: `chore(repo): inicializa repositório com docs e .gitignore`

---

### T2: Workspace pnpm + Turborepo

**What**: `package.json` raiz (`engines.node` `>=24 <25`, `packageManager` pnpm 10, scripts `dev build lint typecheck test depcruise verify`), `pnpm-workspace.yaml`, `.npmrc` (`engine-strict`, `save-exact`, `inject-workspace-packages`), `.node-version`, `turbo.json`.
**Where**: `package.json`, `pnpm-workspace.yaml`, `.npmrc`, `.node-version`, `turbo.json`
**Depends on**: T1
**Reuses**: AD-001, AD-002
**Requirement**: MONO-01, MONO-02, MONO-03

**Done when**:

- [x] `pnpm install` passa no Node 24 e gera `pnpm-lock.yaml`
- [x] Com Node 23 o install aborta com erro de engine (walk)
- [x] Nenhum `package.json` tem `^`, `~` ou `*` fora de `workspace:*`

**Tests**: none
**Gate**: build
**Commit**: `chore(repo): configura workspace pnpm e turborepo`

---

### T3: `@mf/tsconfig`

**What**: `base.json` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `NodeNext`), `library.json`, `nest.json` (decorators + metadata), `react.json` (`Bundler`, `jsx`).
**Where**: `packages/tsconfig/base.json`
**Depends on**: T2
**Reuses**: -
**Requirement**: MONO-05

**Done when**:

- [x] Flags exigidas presentes em `base.json` e herdadas pelos demais

**Tests**: none
**Gate**: build
**Commit**: `chore(tsconfig): adiciona configurações base do typescript`

---

### T4: `@mf/eslint-config`

**What**: Flat configs `base` (typescript-eslint `strictTypeChecked`, `no-explicit-any`, `no-non-null-assertion`, `ban-ts-comment`, ordem de imports), `nest`, `react`; teste com `ESLint.lintText`.
**Where**: `packages/eslint-config/src/index.ts`
**Depends on**: T3
**Reuses**: -
**Requirement**: QUAL-01, QUAL-02

**Done when**:

- [x] `index.spec.ts` prova que `any`, `!` e `@ts-ignore` geram erro e que código limpo passa
- [x] Gate passa: `pnpm turbo test --filter @mf/eslint-config`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(eslint-config): adiciona configuração flat estrita`

---

### T5: Prettier

**What**: `.prettierrc.json` (100, aspas simples, `;`, trailing commas), `.prettierignore`, `prettier --check .` no `lint` raiz.
**Where**: `.prettierrc.json`
**Depends on**: T4
**Reuses**: -
**Requirement**: QUAL-01

**Done when**:

- [x] `pnpm lint` passa sem warnings

**Tests**: none
**Gate**: build
**Commit**: `chore(repo): configura prettier`

---

### T6: husky, lint-staged e commitlint

**What**: `.husky/pre-commit` (lint-staged), `.husky/commit-msg` (commitlint), `commitlint.config.mjs` com `scope-enum` e escopo obrigatório, config do lint-staged.
**Where**: `commitlint.config.mjs`
**Depends on**: T5
**Reuses**: -
**Requirement**: QUAL-03, QUAL-04

**Done when**:

- [x] `update stuff` reprovado; `feat(api): adiciona health` aprovado
- [x] Commit desta tarefa passa pelo lint-staged (walk)

**Tests**: none
**Gate**: build
**Commit**: `chore(repo): adiciona husky, lint-staged e commitlint`

---

### T7: shared-kernel — pacote, `Result` e `DomainError`

**What**: Scaffold do pacote (ESM, build `tsc`, vitest com cobertura ≥ 90% linhas/branches no `test`), `result/result.ts`, `domain/domain-error.ts`.
**Where**: `packages/shared-kernel/src/result/result.ts`
**Depends on**: None (fase anterior concluída)
**Reuses**: -
**Requirement**: KERN-01, KERN-02, KERN-18

**Done when**:

- [x] Testes KERN-01, KERN-02 passam; `package.json` só depende de `decimal.js`
- [x] Gate passa: `pnpm turbo test --filter @mf/shared-kernel`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(shared-kernel): adiciona Result e DomainError`

---

### T8: shared-kernel — `Entity`, `ValueObject`, `AggregateRoot`, `DomainEvent`

**What**: Blocos DDD em `domain/`.
**Where**: `packages/shared-kernel/src/domain/aggregate-root.ts`
**Depends on**: T7
**Reuses**: T7
**Requirement**: KERN-03, KERN-04, KERN-05

**Done when**:

- [x] Testes KERN-03..05 passam
- [x] Gate passa: `pnpm turbo test --filter @mf/shared-kernel`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(shared-kernel): adiciona Entity, ValueObject e AggregateRoot`

---

### T9: shared-kernel — `Decimal`

**What**: VO sobre decimal.js (34 dígitos, HALF_EVEN), forma canônica, validação, divisão por zero.
**Where**: `packages/shared-kernel/src/values/decimal.ts`
**Depends on**: T8
**Reuses**: T7, T8
**Requirement**: KERN-06, KERN-07, KERN-08, KERN-09, KERN-10

**Done when**:

- [x] Testes KERN-06..10 passam
- [x] Gate passa: `pnpm turbo test --filter @mf/shared-kernel`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(shared-kernel): adiciona VO Decimal`

---

### T10: shared-kernel — `Money`

**What**: VO em BRL sobre `Decimal`.
**Where**: `packages/shared-kernel/src/values/money.ts`
**Depends on**: T9
**Reuses**: T9
**Requirement**: KERN-11

**Done when**:

- [x] Testes KERN-11 passam
- [x] Gate passa: `pnpm turbo test --filter @mf/shared-kernel`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(shared-kernel): adiciona VO Money`

---

### T11: shared-kernel — `Percentage`

**What**: VO de fração com `toPercentPoints()`.
**Where**: `packages/shared-kernel/src/values/percentage.ts`
**Depends on**: T10
**Reuses**: T9
**Requirement**: KERN-12

**Done when**:

- [x] Testes KERN-12 passam
- [x] Gate passa: `pnpm turbo test --filter @mf/shared-kernel`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(shared-kernel): adiciona VO Percentage`

---

### T12: shared-kernel — `LocalDate`

**What**: Data de negócio sem fuso: `of`, `parse`, `plusDays`, `plusMonths` (clamp), `daysUntil`, comparações.
**Where**: `packages/shared-kernel/src/values/local-date.ts`
**Depends on**: T11
**Reuses**: T7
**Requirement**: KERN-13, KERN-14, KERN-15, KERN-16

**Done when**:

- [x] Testes KERN-13..16 passam, inclusive rodando com `TZ=Pacific/Kiritimati` e `TZ=Etc/GMT+12`
- [x] Gate passa: `pnpm turbo test --filter @mf/shared-kernel`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(shared-kernel): adiciona VO LocalDate`

---

### T13: shared-kernel — `Clock` e portas

**What**: `time/clock.ts`, `ports/unit-of-work.ts`, `ports/domain-event-publisher.ts`, `index.ts` com a API pública; atualizar `folder-structure.md` com `ports/`.
**Where**: `packages/shared-kernel/src/index.ts`
**Depends on**: T12
**Reuses**: T7–T12
**Requirement**: KERN-17, KERN-18

**Done when**:

- [x] Teste KERN-17 (tipo implementável com `FixedClock` local ao teste) passa
- [x] Cobertura ≥ 90% linhas e branches; `pnpm build` gera `dist`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(shared-kernel): adiciona Clock e portas de aplicação`

---

### T14: `@mf/contracts` — health e Problem Details

**What**: Pacote (só `zod`), `common/health.dto.ts`, `common/problem-details.ts`.
**Where**: `packages/contracts/src/common/health.dto.ts`
**Depends on**: None (fase anterior concluída)
**Reuses**: -
**Requirement**: API-01

**Done when**:

- [x] Specs aceitam/rejeitam os formatos de API-01/02 e Problem Details
- [x] Gate passa: `pnpm turbo test --filter @mf/contracts`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(contracts): adiciona contratos de health e problem details`

---

### T15: API — scaffold e config de ambiente

**What**: `apps/api` (Nest 11, `nest-cli.json`, tsconfig, eslint, vitest com projetos `unit`/`int` + `unplugin-swc`), `config/env.schema.ts`, `config/app-config.ts`.
**Where**: `apps/api/src/config/env.schema.ts`
**Depends on**: T14
**Reuses**: T3, T4
**Requirement**: API-11, API-12

**Done when**:

- [x] `env.schema.spec.ts`: `PORT=abc` lança mencionando `PORT`; `HOST` padrão `127.0.0.1`
- [x] Gate passa: `pnpm turbo test --filter api`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(api): adiciona scaffold e validação de ambiente`

---

### T16: API — Prisma, migração baseline e `PrismaService`

**What**: `prisma.config.ts`, `prisma/schema/_base.prisma`, migração `00000000000000_baseline`, `PrismaService` (adapter better-sqlite3, cria diretório, WAL), scripts `prisma:migrate`/`prisma:generate`, helper `test/integration/support/create-test-app.ts` (parte de banco).
**Where**: `apps/api/src/shared/infrastructure/prisma/prisma.service.ts`
**Depends on**: T15
**Reuses**: -
**Requirement**: DB-01, DB-02, DB-03

**Done when**:

- [x] `database.int-spec.ts`: migração em diretório vazio cria o banco e registra a baseline; `journal_mode` = `wal`; diretório inexistente é criado
- [x] Gate passa: `pnpm --filter api test:int`

**Tests**: integration
**Gate**: full
**Commit**: `feat(api): configura prisma com sqlite e migração baseline`

---

### T17: API — `SystemClock`

**What**: `Clock` com data em America/Sao_Paulo.
**Where**: `apps/api/src/shared/infrastructure/clock/system-clock.ts`
**Depends on**: T16
**Reuses**: T13
**Requirement**: API-10

**Done when**:

- [x] Spec API-10 passa (instante `2026-10-29T01:30:00Z` → `2026-10-28`)
- [x] Gate passa: `pnpm turbo test --filter api`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(api): adiciona SystemClock no fuso de São Paulo`

---

### T18: API — `PrismaUnitOfWork`

**What**: UoW com `AsyncLocalStorage`, rollback em exceção ou `Err`.
**Where**: `apps/api/src/shared/infrastructure/prisma/transaction.ts`
**Depends on**: T17
**Reuses**: T16
**Requirement**: API-07, API-08

**Done when**:

- [x] `unit-of-work.int-spec.ts`: commit em `Ok`; rollback em throw e em `Err`, conferido pelo client base
- [x] Gate passa: `pnpm --filter api test:int`

**Tests**: integration
**Gate**: full
**Commit**: `feat(api): adiciona unit of work transacional`

---

### T19: API — `NestDomainEventPublisher`

**What**: Publica eventos em ordem pelo `eventName` via `EventEmitter2`.
**Where**: `apps/api/src/shared/infrastructure/events/nest-domain-event-publisher.ts`
**Depends on**: T18
**Reuses**: T13
**Requirement**: API-09

**Done when**:

- [x] Spec API-09 passa com `EventEmitter2` real
- [x] Gate passa: `pnpm turbo test --filter api`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(api): adiciona publicador de eventos de domínio`

---

### T20: API — filtro Problem Details e `resultToHttp`

**What**: Filtro global e mapeamento `DomainError.code` → status.
**Where**: `apps/api/src/shared/presentation/http/problem-details.filter.ts`
**Depends on**: T19
**Reuses**: T14
**Requirement**: API-03, API-04, API-06

**Done when**:

- [x] Specs unitários: 404 `NOT_FOUND`, 500 `INTERNAL_ERROR` sem stack, `*_NOT_FOUND`/`*_CONFLICT`/outro → 404/409/422
- [x] Gate passa: `pnpm turbo test --filter api`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(api): adiciona filtro problem details e result-to-http`

---

### T21: API — `ZodValidationPipe`

**What**: Pipe que valida com schema Zod e gera 400 `VALIDATION_ERROR`.
**Where**: `apps/api/src/shared/presentation/http/zod-validation.pipe.ts`
**Depends on**: T20
**Reuses**: T20
**Requirement**: API-05

**Done when**:

- [x] Spec API-05 passa (entrada inválida → `errors[{path,message}]`)
- [x] Gate passa: `pnpm turbo test --filter api`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(api): adiciona pipe de validação zod`

---

### T22: API — `SharedModule`, `AppModule`, `main.ts` e health

**What**: Composição (`shared.module.ts`, `shared.tokens.ts`, `app.module.ts`, `configure-app.ts`, `main.ts`) e `HealthController`; helper de app de teste completo.
**Where**: `apps/api/src/shared/presentation/http/health.controller.ts`
**Depends on**: None (fase anterior concluída)
**Reuses**: T15–T21
**Requirement**: API-01, API-02, API-03, API-04, API-05, API-12

**Done when**:

- [x] `health.int-spec.ts`: 200 com banco; 503 com `PrismaService` falhando
- [x] `problem-details.int-spec.ts`: rota desconhecida → 404 `application/problem+json`; exceção e validação por controller de teste → 500 e 400
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full
**Commit**: `feat(api): compõe shared module e endpoint de health`

---

### T23: API — logs pino com `requestId`

**What**: `LoggerModule` (JSON, nível do env, `genReqId`, header `x-request-id`).
**Where**: `apps/api/src/app.module.ts`
**Depends on**: T22
**Reuses**: T22
**Requirement**: API-13

**Done when**:

- [x] `logging.int-spec.ts`: resposta ecoa `x-request-id` enviado e gera um quando ausente; linha de log capturada é JSON com `req.id`
- [x] Gate passa: `pnpm --filter api test:int`

**Tests**: integration
**Gate**: full
**Commit**: `feat(api): adiciona logs estruturados com request id`

---

### T24: API — OpenAPI em `/api/docs`

**What**: Swagger com nestjs-zod fora de produção.
**Where**: `apps/api/src/configure-app.ts`
**Depends on**: T23
**Reuses**: T22
**Requirement**: API-14

**Done when**:

- [x] `openapi.int-spec.ts`: 200 em `test`; 404 em `production`
- [x] Gate passa: `pnpm --filter api test:int`

**Tests**: integration
**Gate**: full
**Commit**: `feat(api): expõe documentação openapi fora de produção`

---

### T25: API — servir a web em produção

**What**: `ServeStaticModule.forRootAsync` com fallback SPA e exclusão de `/api`.
**Where**: `apps/api/src/app.module.ts`
**Depends on**: T24
**Reuses**: T22
**Requirement**: API-15

**Done when**:

- [x] `serve-static.int-spec.ts` (dist temporário): `/` e `/ranking` → `index.html`; `/api/x` → 404 problem json; fora de produção `/` → 404
- [x] Gate passa: `pnpm --filter api test:int`

**Tests**: integration
**Gate**: full
**Commit**: `feat(api): serve a web compilada em produção`

---

### T26: Fakes de teste

**What**: `FixedClock`, `InMemoryDomainEventPublisher`, `InlineUnitOfWork`.
**Where**: `apps/api/test/fakes/fixed-clock.ts`
**Depends on**: T25
**Reuses**: T13
**Requirement**: KERN-17, API-09

**Done when**:

- [x] Specs de cada fake passam
- [x] Gate passa: `pnpm turbo test --filter api`

**Tests**: unit
**Gate**: quick
**Commit**: `test(api): adiciona fakes de clock, publisher e unit of work`

---

### T27: dependency-cruiser e teste de regras

**What**: `.dependency-cruiser.cjs`, script `depcruise`, fixtures por regra e `dependency-rules.int-spec.ts`.
**Where**: `.dependency-cruiser.cjs`
**Depends on**: T26
**Reuses**: design (regras)
**Requirement**: ARCH-01..07 (ARCH-01, ARCH-02, ARCH-03, ARCH-04, ARCH-05, ARCH-06, ARCH-07), DB-04, MONO-05

**Done when**:

- [x] `pnpm depcruise` passa no código real
- [x] Cada fixture reprova com a regra esperada
- [x] Gate passa: `pnpm build && pnpm typecheck && pnpm lint && pnpm depcruise && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full
**Commit**: `chore(repo): adiciona regras de arquitetura com dependency-cruiser`

---

### T28: Web — scaffold

**What**: Vite 8 + React 19 + TS + Tailwind v4 + `shadcn init` (`components.json`), vitest + Testing Library + jsdom, `index.html` (`lang`, `title`), proxy `/api`, eslint.
**Where**: `apps/web/vite.config.ts`
**Depends on**: None (fase anterior concluída)
**Reuses**: T3, T4
**Requirement**: WEB-08, MONO-04

**Done when**:

- [x] `index-html.test.ts`: `lang="pt-BR"` e título
- [x] Gate passa: `pnpm turbo test --filter web`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(web): adiciona scaffold vite, react, tailwind e shadcn`

---

### T29: Web — tema do design system e Inter

**What**: `styles/globals.css` com tokens → variáveis shadcn, `@theme`; `@fontsource-variable/inter` no `main.tsx`.
**Where**: `apps/web/src/styles/globals.css`
**Depends on**: T28
**Reuses**: `DESIGN-coinbase.md`, `frontend-react.md`
**Requirement**: WEB-04, WEB-05

**Done when**:

- [x] `theme.test.ts` confere cada variável da tabela de `frontend-react.md`
- [x] Gate passa: `pnpm turbo test --filter web`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(web): aplica tema do design system`

---

### T30: Web — `DisclaimerBanner`

**What**: Componente com texto exato RNF-LEG-01, `role="note"`.
**Where**: `apps/web/src/components/common/disclaimer-banner.tsx`
**Depends on**: T29
**Reuses**: -
**Requirement**: WEB-01

**Done when**:

- [x] Teste WEB-01 compara o texto completo
- [x] Gate passa: `pnpm turbo test --filter web`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(web): adiciona banner de aviso legal`

---

### T31: Web — app shell, router e home

**What**: `shadcn add sidebar`, `app/layouts/app-shell.tsx`, `app/router.tsx`, `app/providers.tsx`, `features/home/pages/home-page.tsx`.
**Where**: `apps/web/src/app/layouts/app-shell.tsx`
**Depends on**: T30
**Reuses**: T30, shadcn `sidebar`
**Requirement**: WEB-02, WEB-06, WEB-07

**Done when**:

- [x] `app-shell.test.tsx`: cabeçalho, item "Início" com `aria-current`, home e banner
- [x] Gate passa: `pnpm turbo test --filter web`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(web): adiciona app shell e página inicial`

---

### T32: Web — página não encontrada

**What**: `components/common/not-found-state.tsx` na rota `*`.
**Where**: `apps/web/src/components/common/not-found-state.tsx`
**Depends on**: T31
**Reuses**: T31
**Requirement**: WEB-03

**Done when**:

- [x] Teste WEB-03: rota desconhecida mostra a mensagem e o link volta a `/`
- [x] Gate passa: `pnpm turbo test --filter web`

**Tests**: unit
**Gate**: quick
**Commit**: `feat(web): adiciona página não encontrada`

---

### T33: E2E — Playwright do app shell

**What**: `apps/e2e` (config com `webServer` api+web em dev, Chromium) e `tests/app-shell.e2e.ts`.
**Where**: `apps/e2e/tests/app-shell.e2e.ts`
**Depends on**: None (fase anterior concluída)
**Reuses**: T22, T31
**Requirement**: WEB-01, WEB-02, WEB-03, WEB-04, WEB-05, WEB-06, WEB-07, WEB-08, MONO-04

**Done when**:

- [x] Todos os testes e2e passam
- [x] Gate passa: `pnpm test && pnpm --filter api test:int && pnpm --filter e2e test`

**Tests**: e2e
**Gate**: full
**Commit**: `test(e2e): cobre o app shell com playwright`

---

### T34: Docker

**What**: `docker/Dockerfile`, `docker-compose.yml`, `.dockerignore`, `docker/smoke-test.sh`.
**Where**: `docker/Dockerfile`
**Depends on**: T33
**Reuses**: T25
**Requirement**: QUAL-07, QUAL-08

**Done when**:

- [x] `bash docker/smoke-test.sh` passa (health 200, `/` com o shell, usuário não-root, porta só em 127.0.0.1)

**Tests**: none
**Gate**: build
**Commit**: `chore(docker): adiciona imagem e compose para produção local`

---

### T35: CI

**What**: `.github/workflows/ci.yml` (Node 24, pnpm, cache, `--frozen-lockfile`, Playwright Chromium, `pnpm verify`, `test:int`, e2e).
**Where**: `.github/workflows/ci.yml`
**Depends on**: T34
**Reuses**: script `verify` (T2)
**Requirement**: QUAL-05, QUAL-06

**Done when**:

- [x] `pnpm verify` passa localmente; falha quando um passo falha (walk com um teste quebrado temporariamente, revertido)

**Tests**: none
**Gate**: build
**Commit**: `ci(ci): adiciona workflow de integração contínua`

---

### T36: README

**What**: Como rodar (Node 24, pnpm, Docker), scripts, aviso de uso pessoal (RNF-LEG-02).
**Where**: `README.md`
**Depends on**: T35
**Reuses**: -
**Requirement**: QUAL-10

**Done when**:

- [x] Seções presentes e conferidas pelo comando da C70

**Tests**: none
**Gate**: build
**Commit**: `docs(docs): adiciona README com execução local`

---

## Checks

**C1** - `pnpm install --frozen-lockfile` instala os 7 workspaces a partir do lockfile commitado (MONO-01, AC 1)
Proof: `pnpm install --frozen-lockfile && node -e "const r=JSON.parse(require('child_process').execSync('pnpm ls -r --depth -1 --json'));process.exit(r.length>=8?0:1)"`

**C2** - Install com Node ≠ 24 aborta com erro de engine (MONO-02, AC 2)
Proof: walk - `nvm exec 23 pnpm install` termina com `ERR_PNPM_UNSUPPORTED_ENGINE`

**C3** - Nenhum `package.json` usa `^`, `~` ou `*` (exceto `workspace:*`) (MONO-03, AC 3)
Proof: `! grep -nE '": "[~*<>^]' $(git ls-files '*package.json')`

**C4** - Via proxy do Vite, `GET :5173/api/health` = 200 (MONO-04, AC 4)
Proof: `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "MONO-04"`

**C5** - `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` ligados; web e api não se importam (MONO-05, AC 5)
Proof: `grep -q '"noUncheckedIndexedAccess": true' packages/tsconfig/base.json && grep -q '"exactOptionalPropertyTypes": true' packages/tsconfig/base.json && grep -q '"strict": true' packages/tsconfig/base.json`

**C6** - `ok(v)` / `err(e)` expõem `ok`/`value`/`error` (KERN-01, AC 1)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/result/result.spec.ts -t "KERN-01"`

**C7** - `DomainError` tem `code`, `message` e `details` opcional (KERN-02, AC 2)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/domain/domain-error.spec.ts -t "KERN-02"`

**C8** - `Entity.equals` por id (KERN-03, AC 3)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/domain/entity.spec.ts -t "KERN-03"`

**C9** - `ValueObject.equals` estrutural (KERN-04, AC 4)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/domain/value-object.spec.ts -t "KERN-04"`

**C10** - `pullEvents` devolve em ordem e esvazia (KERN-05, AC 5)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/domain/aggregate-root.spec.ts -t "KERN-05"`

**C11** - `0.1 + 0.2` = `"0.3"` (KERN-06, AC 6)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/values/decimal.spec.ts -t "KERN-06"`

**C12** - Forma canônica `"1.50"→"1.5"`, `"1e-7"→"0.0000001"`, `"-0"→"0"`, `"1000"→"1000"` (KERN-07, AC 7)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/values/decimal.spec.ts -t "KERN-07"`

**C13** - Entrada inválida → `Err` `DECIMAL_INVALID` (KERN-08, AC 8)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/values/decimal.spec.ts -t "KERN-08"`

**C14** - Divisão por zero → `Err` `DECIMAL_DIVISION_BY_ZERO` (KERN-09, AC 9)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/values/decimal.spec.ts -t "KERN-09"`

**C15** - Operações, comparações e `"1.0"` igual a `"1"` (KERN-10, AC 10)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/values/decimal.spec.ts -t "KERN-10"`

**C16** - `Money` soma, subtrai e multiplica com valor exato (KERN-11, AC 11)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/values/money.spec.ts -t "KERN-11"`

**C17** - `Percentage` `0.2345` → `23.45` pontos; aceita negativo e > 1 (KERN-12, AC 12)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/values/percentage.spec.ts -t "KERN-12"`

**C18** - `LocalDate.parse("2026-10-28")` ida e volta (KERN-13, AC 13)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/values/local-date.spec.ts -t "KERN-13"`

**C19** - Datas impossíveis → `Err` `LOCAL_DATE_INVALID` (KERN-14, AC 14)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/values/local-date.spec.ts -t "KERN-14"`

**C20** - `plusMonths` com clamp (`01-31`+1 = `02-28`; `2028-02-29`+12 = `2029-02-28`) (KERN-15, AC 15)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/values/local-date.spec.ts -t "KERN-15"`

**C21** - Aritmética e comparações independem do fuso do host (KERN-16, AC 16)
Proof: `cd packages/shared-kernel && TZ=Pacific/Kiritimati pnpm exec vitest run src/values/local-date.spec.ts -t "KERN-16" && TZ=Etc/GMT+12 pnpm exec vitest run src/values/local-date.spec.ts -t "KERN-16"`

**C22** - `Clock` expõe `today(): LocalDate` e `now(): Date` (KERN-17, AC 17)
Proof: `cd apps/api && pnpm exec vitest run test/fakes/fixed-clock.spec.ts -t "KERN-17"`

**C23** - shared-kernel só depende de `decimal.js` e reprova abaixo de 90% de cobertura (KERN-18, AC 18)
Proof: `pnpm --filter @mf/shared-kernel test && grep -qE '"?lines"?: 90' packages/shared-kernel/vitest.config.ts && node -e "const d=require('./packages/shared-kernel/package.json').dependencies;process.exit(Object.keys(d).join()==='decimal.js'?0:1)"`

**C24** - `GET /api/health` = 200 `{"status":"ok","database":"up"}` válido no schema (API-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run test/integration/health.int-spec.ts -t "API-01"`

**C25** - Banco inacessível → 503 `{"status":"error","database":"down"}` (API-02, AC 2)
Proof: `cd apps/api && pnpm exec vitest run test/integration/health.int-spec.ts -t "API-02"`

**C26** - Rota desconhecida → 404 problem+json `NOT_FOUND` (API-03, AC 3)
Proof: `cd apps/api && pnpm exec vitest run test/integration/problem-details.int-spec.ts -t "API-03"`

**C27** - Exceção → 500 `INTERNAL_ERROR` sem stack (API-04, AC 4)
Proof: `cd apps/api && pnpm exec vitest run test/integration/problem-details.int-spec.ts -t "API-04"`

**C28** - Entrada inválida → 400 `VALIDATION_ERROR` com `errors` (API-05, AC 5)
Proof: `cd apps/api && pnpm exec vitest run test/integration/problem-details.int-spec.ts -t "API-05"`

**C29** - `resultToHttp`: `*_NOT_FOUND`→404, `*_CONFLICT`→409, outro→422 (API-06, AC 6)
Proof: `cd apps/api && pnpm exec vitest run src/shared/presentation/http/result-to-http.spec.ts -t "API-06"`

**C30** - UoW commita em `Ok` (API-07, AC 7)
Proof: `cd apps/api && pnpm exec vitest run test/integration/unit-of-work.int-spec.ts -t "API-07"`

**C31** - UoW faz rollback em throw e em `Err` (API-08, AC 8)
Proof: `cd apps/api && pnpm exec vitest run test/integration/unit-of-work.int-spec.ts -t "API-08"`

**C32** - `publishAll` emite em ordem pelo `eventName` (API-09, AC 9)
Proof: `cd apps/api && pnpm exec vitest run src/shared/infrastructure/events/nest-domain-event-publisher.spec.ts -t "API-09"`

**C33** - `2026-10-29T01:30:00Z` → `today()` = `2026-10-28` (API-10, AC 10)
Proof: `cd apps/api && pnpm exec vitest run src/shared/infrastructure/clock/system-clock.spec.ts -t "API-10"`

**C34** - Env inválido impede o boot e nomeia a variável (API-11, AC 11)
Proof: `cd apps/api && pnpm exec vitest run src/config/env.schema.spec.ts -t "API-11"`

**C35** - Sem `HOST`, escuta só em `127.0.0.1` (API-12, AC 12)
Proof: `cd apps/api && pnpm exec vitest run test/integration/bootstrap.int-spec.ts -t "API-12" && pnpm exec vitest run src/config/env.schema.spec.ts -t "API-12"`

**C36** - Log JSON com `requestId` por requisição (API-13, AC 13)
Proof: `cd apps/api && pnpm exec vitest run test/integration/logging.int-spec.ts -t "API-13"`

**C37** - `/api/docs` fora de produção (API-14, AC 14)
Proof: `cd apps/api && pnpm exec vitest run test/integration/openapi.int-spec.ts -t "API-14"`

**C38** - Em produção serve a web com fallback SPA (API-15, AC 15)
Proof: `cd apps/api && pnpm exec vitest run test/integration/serve-static.int-spec.ts -t "API-15"`

**C39** - Schema em `prisma/schema/` com `_base.prisma` (generator + sqlite) (DB-01, AC 1)
Proof: `grep -q 'provider = "sqlite"' apps/api/prisma/schema/_base.prisma && grep -q 'generator' apps/api/prisma/schema/_base.prisma`

**C40** - Migração em diretório vazio cria `app.db` e registra a baseline (DB-02, AC 2)
Proof: `cd apps/api && pnpm exec vitest run test/integration/database.int-spec.ts -t "DB-02"`

**C41** - SQLite em WAL (DB-03, AC 3)
Proof: `cd apps/api && pnpm exec vitest run test/integration/database.int-spec.ts -t "DB-03"`

**C42** - Client Prisma importado só nas pastas permitidas (DB-04, AC 4)
Proof: `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "DB-04"`

**C43** - Banner com texto exato RNF-LEG-01 em qualquer rota (WEB-01, AC 1)
Proof: `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-01"`

**C44** - `/` mostra shell, "Início" atual e texto da home (WEB-02, AC 2)
Proof: `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-02"`

**C45** - Rota desconhecida → "Página não encontrada" e "Voltar ao início" leva a `/` (WEB-03, AC 3)
Proof: `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-03"`

**C46** - Variáveis do tema = tokens do design system (WEB-04, AC 4)
Proof: `cd apps/web && pnpm exec vitest run src/styles/theme.test.ts -t "WEB-04"`

**C47** - Inter servida da própria origem; nenhuma requisição a terceiros (WEB-05, AC 5)
Proof: `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-05"`

**C48** - Em 360 px, sidebar escondida atrás de "Abrir menu" e sem scroll horizontal (WEB-06, AC 6)
Proof: `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-06"`

**C49** - "Abrir menu" abre a sidebar com "Início" alcançável por teclado (WEB-07, AC 7)
Proof: `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-07"`

**C50** - `lang="pt-BR"` e título "Fórmula Mágica B3" (WEB-08, AC 8)
Proof: `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-08"`

**C51** - `pnpm depcruise` passa no código real (ARCH-01, AC 1)
Proof: `pnpm depcruise`

**C52** - `domain` → `@nestjs/*` reprovado (ARCH-02, AC 2)
Proof: `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "ARCH-02"`

**C53** - `domain`/`application` → `@prisma`, `zod`, `@mf/contracts`, `node:` reprovados (ARCH-03, AC 3)
Proof: `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "ARCH-03"`

**C54** - Direção entre camadas reprovada (ARCH-04, AC 4)
Proof: `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "ARCH-04"`

**C55** - Import entre contextos fora de `index.ts`/`adapters` reprovado (ARCH-05, AC 5)
Proof: `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "ARCH-05"`

**C56** - web↔api, feature↔feature e `ui`→`features` reprovados (ARCH-06, AC 6)
Proof: `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "ARCH-06"`

**C57** - Dependências proibidas dos pacotes reprovadas (ARCH-07, AC 7)
Proof: `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "ARCH-07"`

**C58** - ESLint strict + Prettier sem warnings (QUAL-01, AC 1)
Proof: `pnpm lint`

**C59** - `any`, `!` e `@ts-ignore` reprovam o lint (QUAL-02, AC 2)
Proof: `cd packages/eslint-config && pnpm exec vitest run src/index.spec.ts -t "QUAL-02"`

**C60** - Mensagem fora do padrão é rejeitada; válida é aceita (QUAL-03, AC 3)
Proof: `f=$(mktemp) && printf 'update stuff\n' > $f && ! pnpm exec commitlint --edit $f && printf 'feat(api): adiciona health\n' > $f && pnpm exec commitlint --edit $f`

**C61** - pre-commit roda lint-staged (QUAL-04, AC 4)
Proof: walk - um commit com arquivo mal formatado sai formatado pelo lint-staged

**C62** - `pnpm verify` roda lint, typecheck, test, build, depcruise e falha se algum falhar (QUAL-05, AC 5)
Proof: `pnpm verify`

**C63** - Workflow roda install congelado, verify, test:int e e2e no Node 24 em push e PR (QUAL-06, AC 6)
Proof: `f=.github/workflows/ci.yml; grep -q 'push' $f && grep -q 'pull_request' $f && grep -q 'frozen-lockfile' $f && grep -q 'pnpm verify' $f && grep -q 'test:int' $f && grep -q 'filter e2e test' $f && grep -qE "node-version: '?24" $f`

**C64** - `docker compose up` sem credenciais: migra, health 200, `/` serve o shell (QUAL-07, AC 7)
Proof: `bash docker/smoke-test.sh`

**C65** - Compose publica só em `127.0.0.1:3000`, volume `./data`, usuário não-root (QUAL-08, AC 8)
Proof: `grep -q '127.0.0.1:3000:3000' docker-compose.yml && grep -q './data:/app/data' docker-compose.yml && grep -qE '^USER node' docker/Dockerfile`

**C66** - `.gitignore` cobre PDF, `.env`, `.env.*` (exceto `.env.example`) e `data/` (QUAL-09, AC 9)
Proof: `git check-ignore -q docs/magic-formula.pdf && git check-ignore -q .env && git check-ignore -q .env.local && git check-ignore -q data/app.db && ! git check-ignore -q .env.example`

**C67** - Diretório de dados inexistente é criado (Edge Case 1)
Proof: `cd apps/api && pnpm exec vitest run test/integration/database.int-spec.ts -t "creates the data directory"`

**C68** - Sem browsers do Playwright, o e2e falha (sem skip silencioso) (Edge Case 2)
Proof: walk - `PLAYWRIGHT_BROWSERS_PATH=/tmp/vazio pnpm --filter e2e test` sai com código ≠ 0 e a dica de `playwright install`

**C69** - Os fakes de teste cumprem o contrato das portas (API-09, AC 9)
Proof: `cd apps/api && pnpm exec vitest run test/fakes/in-memory-domain-event-publisher.spec.ts -t "API-09"`

**C70** - README documenta pnpm, Docker, Node 24 e aviso de uso pessoal (QUAL-10, AC 10)
Proof: `grep -q 'pnpm dev' README.md && grep -q 'docker compose up' README.md && grep -q 'Node.js 24' README.md && grep -qi 'uso pessoal' README.md`

---

## Handoff

**Settled mid-build:** 2026-10-28 - pasta `packages/shared-kernel/src/ports/` aprovada (user: "1 - pode"); execução por sub-agentes (user: "2 - sub-agents"); Node 24 instalado (user: "3 - pronto")
**Dispatched:** lote 1 (fase 1, T1–T6) - HEAD: sem repositório - 2026-10-28 - returned (T1–T6 ok); lote 2 (fase 2, T7–T13) - HEAD: d6e840f - 2026-10-28 - returned (T7–T13 ok); lote 3 (fase 3, T14–T21) - HEAD: 041da45 - 2026-10-28 - returned (T14–T21 ok); lote 4 (fase 4, T22–T27) - HEAD: bebbac4 - 2026-10-28 - returned (T22–T27 ok); lote 5 (fases 5–6, T28–T36) - HEAD: 8bd7c6d - 2026-10-28 - returned (T28–T36 ok); Verifier - HEAD: b281f15 - 2026-10-28 - returned (FAIL, 4 achados); fixer - 2026-10-28 - returned (4 achados fechados); rodada 2 - HEAD: e57318b - 2026-10-30 - gate exit 0
**Walked:** T2/C2 - Node v23.5.0 (`~/.nvm/versions/node/v23.5.0`), `pnpm install --frozen-lockfile` numa cópia descartável de `package.json`/`.npmrc`/lockfile: `ERR_PNPM_UNSUPPORTED_ENGINE`, "Expected version: 24.x, Got: v23.5.0", exit 1; T6/C61 - staged `commitlint.config.mjs` mal formatado (aspas duplas, espaços) e `packages/eslint-config/src/index.ts` com exports fora de ordem; `pnpm exec lint-staged` (o mesmo do pre-commit) rodou `eslint --fix` só no arquivo de `packages/` e `prettier --write` em todos, restageou ambos corrigidos (exit 0); o commit da T6 passou pelos hooks pre-commit e commit-msg; T22 - `pnpm turbo build --filter api` + `node dist/main.js` (sem `HOST`, `DATABASE_URL` no scratchpad): `curl -i http://127.0.0.1:3000/api/health` → `HTTP/1.1 200 OK` `{"status":"ok","database":"up"}`; `ss -ltnp` mostrou só `127.0.0.1:3000`; processo parado; T33/edge case 2 - `PLAYWRIGHT_BROWSERS_PATH=<diretório vazio no scratchpad> pnpm --filter e2e test`: "browserType.launch: Executable doesn't exist" com a dica `pnpm exec playwright install`, 8 failed / 1 passed (MONO-04 não abre navegador), exit 1, nada pulado; T35/C62 - título esperado trocado temporariamente em `apps/web/src/index-html.test.ts`: `pnpm verify` falhou em `web#test` ("titles the page") com exit 1; arquivo revertido com `git checkout` e `pnpm verify` voltou a exit 0

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6

Phase 1:  T1 → T2 → T3 → T4 → T5 → T6
Phase 2:  T7 → T8 → T9 → T10 → T11 → T12 → T13
Phase 3:  T14 → T15 → T16 → T17 → T18 → T19 → T20 → T21
Phase 4:  T22 → T23 → T24 → T25 → T26 → T27
Phase 5:  T28 → T29 → T30 → T31 → T32
Phase 6:  T33 → T34 → T35 → T36
```
