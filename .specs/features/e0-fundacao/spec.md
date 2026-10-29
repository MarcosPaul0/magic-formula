# E0 — Fundação do projeto Specification

**Approved**: 2026-10-28 - user: "aprovado"

## Problem Statement

O repositório tem só documentação. Antes de implementar qualquer regra do livro (E1+), é preciso um esqueleto executável que já imponha a arquitetura (Clean Architecture + DDD), a aritmética decimal, o aviso legal e o design system, com CI que reprova violações. Sem isso, cada etapa seguinte reinventaria infraestrutura e as regras de `.claude/rules/` ficariam só no papel.

## Goals

- [ ] `pnpm dev` e `docker compose up` sobem a API (`GET /api/health` = 200) e a web com o app shell no tema do design system.
- [ ] `@mf/shared-kernel` entrega os blocos de DDD e os VOs `Decimal`, `Money`, `Percentage` e `LocalDate`, com cobertura ≥ 90% de linhas e branches.
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm depcruise` passa, e `pnpm depcruise` reprova um import proibido num teste automatizado.

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Bounded contexts (`modules/<context>/`) e tabelas de negócio | Chegam a partir da E1; regra "não criar pastas vazias" |
| `Cnpj` e `Ticker` no shared-kernel | Não constam no entregável da E0; entram na E1 com a ingestão |
| `HTTP_DOWNLOADER` e `FILE_STORAGE` no `SharedModule` | Entregável da E0 lista só Prisma, UoW, Clock, publisher, filtro e pipe; ambos servem à ingestão (E1) |
| Tabela de feriados B3 | Pertence a `review-calendar` (E4) |
| `lib/api-client.ts`, TanStack Query, MSW e chamadas da web à API | Nenhuma tela da E0 consome dados; entram na E1 |
| Navegação para rotas futuras (`/dados`, `/ranking`…) | As telas não existem; cada etapa adiciona seu item de menu |
| Tema escuro | O design system define apenas o tema claro |
| Verificação automática de licenças (RNF-CUS-03) | Fora da tabela de entregáveis da E0; licença é conferida ao adicionar cada dependência (todas as da ADR-0001 são permissivas) |
| Autenticação, HTTPS, PostgreSQL | E5 / evolução futura |
| Atualização de `07-rastreabilidade.md` | A matriz só lista RFs, e a E0 não implementa RF |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Versão do Node | `engines.node` `>=24 <25`, `.node-version` = 24, `engine-strict=true`; você instala o Node 24 antes da execução | ADR-0001; máquina está no 23.5.0 | y - user: "Exigir Node 24 (Recomendado)" |
| Repositório git | `git init` com `main` (commit inicial com docs, `.claude` e `.gitignore`), tarefas na branch `chore/e0-fundacao`; nada vai para remoto | Fluxo exige commit atômico por tarefa | y - user: "git init + branch (Recomendado)" |
| Onde aparece o `DisclaimerBanner` | No layout `app-shell`, em todas as rotas (inclusive 404) | folder-structure.md coloca o banner no app shell | y - user: "Em todas as telas (Recomendado)" |
| Migração inicial | Migração baseline sem tabelas; o health check faz `SELECT 1` | Nenhuma tabela de negócio existe na E0 | y - user: "Migração baseline vazia (Recomendado)" |
| Fonte Inter | Auto-hospedada via `@fontsource-variable/inter` (nova dependência de runtime da web, OFL) | RNF-SEG-01: app local não faz requisições a terceiros; Google Fonts vazaria acesso | y - user: "aprovado" |
| `Decimal`: precisão e arredondamento | decimal.js com 34 dígitos significativos e `ROUND_HALF_EVEN`; o domínio não arredonda (só apresentação) | 03 não define arredondamento intermediário; 34 dígitos = decimal128 | y - user: "aprovado" |
| Formato canônico do `Decimal` | Notação simples, sem expoente, sem zeros à direita, `-0` vira `0` (`"1.50"`→`"1.5"`, `"1e-7"`→`"0.0000001"`) | Mesmo valor ⇒ mesmo `TEXT` no banco ⇒ determinismo | y - user: "aprovado" |
| `LocalDate.plusMonths` no fim do mês | Ajusta para o último dia do mês destino (`2026-01-31`+1 = `2026-02-28`; `2028-02-29`+12 = `2029-02-28`) | Aniversário do lote (+12 meses) precisa de data válida | y - user: "aprovado" |
| `Percentage` | Guarda a fração (`0.2345` = 23,45%); aceita negativos e > 1 | Retornos podem ser negativos ou > 100% | y - user: "aprovado" |
| `UnitOfWork.run` com `Result` de erro | Faz rollback quando a função lança **ou** retorna `Err` | Erro esperado não pode deixar escrita parcial (RNF-CON-01) | y - user: "aprovado" |
| Mapeamento `DomainError.code` → HTTP | `*_NOT_FOUND` → 404, `*_CONFLICT` → 409, demais → 422 | patterns.md: 404 / 409 / 422 | y - user: "aprovado" |
| Rota do health check | `/api/health`, fora do versionamento `/api/v1` | DoD cita `/api/health` literalmente | y - user: "aprovado" |
| Escopos do commitlint | `api`, `web`, `e2e`, `shared-kernel`, `contracts`, `tsconfig`, `eslint-config`, os 8 contextos, `deps`, `ci`, `docker`, `repo`, `docs`; escopo obrigatório | AGENTS.md: escopo = contexto ou app | y - user: "aprovado" |
| Prova da CI | Workflow GitHub Actions chama `pnpm verify`, `test:int` e `e2e`; a prova local é rodar os mesmos scripts | Sem remoto, a CI não roda aqui | y - user: "aprovado" |
| Teste do depcruise | `apps/api/test/integration/dependency-rules.int-spec.ts` roda o dependency-cruiser sobre fixtures em `apps/api/test/fixtures/architecture/` (excluídas da execução normal) | DoD exige falha proposital num teste | y - user: "aprovado" |
| Conteúdo da home vazia | Título "Início" e o texto "Importe os dados da CVM e da B3 para começar." | A próxima etapa (E1) é a importação | y - user: "aprovado" |

**Open questions:** none - all resolved or logged above (required before the spec is confirmed).

---

## User Stories

### P1: Monorepo executável ⭐ MVP

**User Story**: Como desenvolvedor, quero instalar e subir api e web com um comando para começar a E1 sem montar infraestrutura.

**Why P1**: Toda etapa seguinte depende disso (RNF-MAN-06, RNF-MAN-02).

**Acceptance Criteria**:

1. WHEN `pnpm install` runs on Node 24 THEN the workspace SHALL install `apps/{api,web,e2e}` and `packages/{shared-kernel,contracts,tsconfig,eslint-config}` from a committed `pnpm-lock.yaml` <!-- MONO-01 -->
2. IF `pnpm install` runs on a Node major other than 24 THEN pnpm SHALL abort with an engine error <!-- MONO-02 -->
3. The workspace SHALL declare every dependency in every `package.json` with an exact version (no `^`, `~`, `*` or ranges) <!-- MONO-03 -->
4. WHEN `pnpm dev` runs THEN the system SHALL serve the API on `127.0.0.1:3000` and the web on `:5173`, and `GET http://localhost:5173/api/health` SHALL return 200 through the Vite proxy <!-- MONO-04 -->
5. The `apps/web` and `apps/api` packages SHALL NOT import each other; the TypeScript configs SHALL enable `strict`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` <!-- MONO-05 -->

**Independent Test**: clonar, `pnpm install`, `pnpm dev`, `curl localhost:5173/api/health`.

---

### P1: Shared kernel ⭐ MVP

**User Story**: Como desenvolvedor de domínio, quero blocos de DDD e VOs decimais e de data prontos para escrever regras do livro sem `number` nem `Date`.

**Why P1**: RNF-PRE-01 e RNF-MAN-01; E2 depende de `Decimal` e `LocalDate`.

**Acceptance Criteria**:

1. WHEN `ok(v)` or `err(e)` is created THEN the `Result` SHALL expose `ok: true` with `value` or `ok: false` with `error` respectively <!-- KERN-01 -->
2. The `DomainError` SHALL carry a stable `code`, a pt-BR `message` and optional `details` <!-- KERN-02 -->
3. WHEN two `Entity` instances have the same id THEN `equals` SHALL return true, and SHALL return false for different ids <!-- KERN-03 -->
4. WHEN two `ValueObject` instances have structurally equal props THEN `equals` SHALL return true <!-- KERN-04 -->
5. WHEN `pullEvents()` is called on an `AggregateRoot` THEN it SHALL return the events in the order `addEvent` recorded them and leave the aggregate with no events <!-- KERN-05 -->
6. WHEN `Decimal.fromString("0.1").plus(Decimal.fromString("0.2"))` is computed THEN `toString()` SHALL return `"0.3"` <!-- KERN-06 -->
7. WHEN a `Decimal` is serialized THEN `toString()` SHALL return the canonical form (`"1.50"`→`"1.5"`, `"1e-7"`→`"0.0000001"`, `"-0"`→`"0"`, `"1000"`→`"1000"`) <!-- KERN-07 -->
8. IF `Decimal.fromString` receives a non-numeric, empty, `NaN` or `Infinity` string THEN it SHALL return `Err` with code `DECIMAL_INVALID` <!-- KERN-08 -->
9. IF a `Decimal` is divided by zero THEN `dividedBy` SHALL return `Err` with code `DECIMAL_DIVISION_BY_ZERO` <!-- KERN-09 -->
10. The `Decimal` SHALL provide `plus`, `minus`, `times`, `dividedBy`, comparison (`compareTo`, `isZero`, `isNegative`, `isPositive`) and `equals` by value (`"1.0"` equals `"1"`) <!-- KERN-10 -->
11. WHEN `Money` values in BRL are added, subtracted or multiplied by a `Decimal` THEN the result SHALL be a `Money` with the exact decimal amount <!-- KERN-11 -->
12. WHEN `Percentage.fromFraction(Decimal "0.2345")` is created THEN `fraction` SHALL be `"0.2345"` and `toPercentPoints()` SHALL be `"23.45"`, accepting negative and above-1 fractions <!-- KERN-12 -->
13. WHEN `LocalDate.parse("2026-10-28")` is called THEN it SHALL return `Ok` and `toString()` SHALL return `"2026-10-28"` <!-- KERN-13 -->
14. IF `LocalDate.of` or `parse` receives an impossible date (`2026-02-30`, `2026-13-01`, `"28/10/2026"`) THEN it SHALL return `Err` with code `LOCAL_DATE_INVALID` <!-- KERN-14 -->
15. WHEN `plusMonths` lands past the end of the target month THEN `LocalDate` SHALL clamp to its last day (`2026-01-31`+1 = `2026-02-28`; `2028-02-29`+12 = `2029-02-28`) <!-- KERN-15 -->
16. The `LocalDate` SHALL provide `plusDays`, `plusMonths`, `daysUntil`, `isBefore`, `isAfter`, `equals` and `compareTo` with no dependency on the host time zone <!-- KERN-16 -->
17. The `Clock` interface SHALL expose `today(): LocalDate` and `now(): Date` <!-- KERN-17 -->
18. The `@mf/shared-kernel` package SHALL depend only on `decimal.js` and keep ≥ 90% line and branch coverage, failing `pnpm test` below it <!-- KERN-18 -->

**Independent Test**: `pnpm --filter @mf/shared-kernel test -- --coverage`.

---

### P1: API base com SharedModule e health ⭐ MVP

**User Story**: Como desenvolvedor, quero a infraestrutura transversal da API pronta para que cada bounded context só escreva suas regras.

**Why P1**: RNF-MAN-01; DoD da E0.

**Acceptance Criteria**:

1. WHEN `GET /api/health` is called with the database reachable THEN the API SHALL return 200 with body `{"status":"ok","database":"up"}`, validated by the `HealthResponse` schema in `@mf/contracts` <!-- API-01 -->
2. IF the database is unreachable WHEN `GET /api/health` is called THEN the API SHALL return 503 with body `{"status":"error","database":"down"}` <!-- API-02 -->
3. WHEN a request hits an unknown route THEN the API SHALL return 404 with `Content-Type: application/problem+json` and fields `type`, `title`, `status`, `detail` and `code` = `NOT_FOUND` <!-- API-03 -->
4. IF a handler throws an unexpected error THEN the API SHALL return 500 `application/problem+json` with `code` = `INTERNAL_ERROR` and a pt-BR `detail` without stack trace <!-- API-04 -->
5. IF input fails the Zod schema in `ZodValidationPipe` THEN the API SHALL return 400 `application/problem+json` with `code` = `VALIDATION_ERROR` and an `errors` list of `{ path, message }` <!-- API-05 -->
6. WHEN `resultToHttp` receives an `Err` THEN it SHALL map `*_NOT_FOUND` to 404, `*_CONFLICT` to 409 and any other code to 422, as Problem Details carrying the `DomainError` code and message <!-- API-06 -->
7. WHEN the function passed to `UnitOfWork.run` resolves to `Ok` THEN its writes SHALL be committed <!-- API-07 -->
8. IF the function passed to `UnitOfWork.run` throws or resolves to `Err` THEN its writes SHALL be rolled back, and repositories using the transactional client SHALL see none of them <!-- API-08 -->
9. WHEN `DomainEventPublisher.publishAll(events)` is called THEN each event SHALL be emitted in order under its `eventName` (`<context>.<kebab-event>`) with its payload <!-- API-09 -->
10. WHEN the system instant is `2026-10-29T01:30:00Z` THEN `SystemClock.today()` SHALL return `2026-10-28` (America/Sao_Paulo) <!-- API-10 -->
11. IF an environment variable fails `env.schema.ts` (e.g. `PORT=abc`) THEN the API SHALL refuse to boot and print the invalid variable name <!-- API-11 -->
12. WHEN `HOST` is not set THEN the API SHALL listen only on `127.0.0.1` <!-- API-12 -->
13. The API SHALL log in structured JSON (pino) with a `requestId` per HTTP request <!-- API-13 -->
14. WHERE `NODE_ENV` is not `production` the API SHALL serve OpenAPI docs at `/api/docs` <!-- API-14 -->
15. WHERE `NODE_ENV` is `production` the API SHALL serve the built web at `/` with SPA fallback for non-`/api` paths <!-- API-15 -->

**Independent Test**: `pnpm --filter api test:int`.

---

### P1: Banco SQLite com Prisma multiarquivo ⭐ MVP

**User Story**: Como desenvolvedor, quero o Prisma configurado com um schema por contexto e migrações versionadas para que a E1 só adicione `market-data.prisma`.

**Why P1**: RNF-MAN-03, RNF-CUS-02.

**Acceptance Criteria**:

1. The Prisma schema SHALL live in `apps/api/prisma/schema/` with `_base.prisma` holding the generator and the SQLite datasource <!-- DB-01 -->
2. WHEN `pnpm --filter api prisma:migrate` runs against an empty data directory THEN it SHALL create `data/app.db` and record the baseline migration in `_prisma_migrations` <!-- DB-02 -->
3. WHEN the API opens the database THEN SQLite SHALL run in WAL journal mode <!-- DB-03 -->
4. The `@prisma/client` import SHALL appear only under `infrastructure/persistence` or `shared/infrastructure/prisma` <!-- DB-04 -->

**Independent Test**: apagar `data/`, rodar a migração e consultar `_prisma_migrations` e `PRAGMA journal_mode`.

---

### P1: App shell web no design system ⭐ MVP

**User Story**: Como investidor, quero abrir o sistema e ver a estrutura da aplicação com o aviso legal para saber que ela é educacional.

**Why P1**: RNF-USA-02, RNF-LEG-01; DoD da E0.

**Acceptance Criteria**:

1. WHEN the user opens any route THEN the web SHALL show the `DisclaimerBanner` with the exact RNF-LEG-01 text: "Ferramenta educacional que aplica de forma automatizada a metodologia publicada no livro 'A Fórmula Mágica' (Joel Greenblatt). Não constitui recomendação de investimento, análise de valores mobiliários ou consultoria nos termos das Resoluções CVM 19 e 20. Rentabilidade passada não garante rentabilidade futura. Decisões de investimento são de responsabilidade exclusiva do usuário." <!-- WEB-01 -->
2. WHEN the user opens `/` THEN the web SHALL show the app shell (header with "Fórmula Mágica B3", sidebar with the "Início" item marked as current) and the home with heading "Início" and the text "Importe os dados da CVM e da B3 para começar." <!-- WEB-02 -->
3. WHEN the user opens an unknown path THEN the web SHALL show "Página não encontrada" and a link "Voltar ao início" that navigates to `/` <!-- WEB-03 -->
4. The `globals.css` theme SHALL set the shadcn variables to the design-system tokens in `frontend-react.md` (`--primary` `#0052ff`, `--background` `#ffffff`, `--foreground` `#0a0b0d`, `--border` `#dee1e6`, `--destructive` `#cf202f`, `--success` `#05b169`, `--warning` `#f4b000`, `--radius` `12px`, and the rest of the table) <!-- WEB-04 -->
5. The web SHALL render text in Inter served from the app's own origin and make no request to third-party hosts <!-- WEB-05 -->
6. WHILE the viewport is 360 px wide the web SHALL hide the sidebar behind a button labelled "Abrir menu" and show no horizontal scroll <!-- WEB-06 -->
7. WHEN the user activates "Abrir menu" at 360 px THEN the web SHALL open the sidebar with the "Início" item reachable by keyboard <!-- WEB-07 -->
8. The `<html>` element SHALL have `lang="pt-BR"` and the page title SHALL be "Fórmula Mágica B3" <!-- WEB-08 -->

**Independent Test**: `pnpm --filter e2e test` (Playwright) e `pnpm --filter web test`.

---

### P1: Regras de arquitetura verificadas ⭐ MVP

**User Story**: Como mantenedor, quero que a CI reprove imports que violam as camadas e os contextos para que a arquitetura não se degrade.

**Why P1**: RNF-MAN-01; DoD exige falha proposital.

**Acceptance Criteria**:

1. WHEN `pnpm depcruise` runs on the real source tree THEN it SHALL exit 0 <!-- ARCH-01 -->
2. IF a file under `modules/<ctx>/domain/` imports `@nestjs/*` THEN dependency-cruiser SHALL report an error and exit non-zero <!-- ARCH-02 -->
3. IF a file under `domain/` or `application/` imports `@prisma/*`, `zod`, `@mf/contracts` or a `node:` builtin THEN dependency-cruiser SHALL report an error <!-- ARCH-03 -->
4. IF a file under `application/` imports from `infrastructure/` or `presentation/`, or `domain/` imports from `application/` THEN dependency-cruiser SHALL report an error <!-- ARCH-04 -->
5. IF a file in context A imports any file of context B other than `modules/B/index.ts`, or imports `index.ts` from outside `infrastructure/adapters/` THEN dependency-cruiser SHALL report an error <!-- ARCH-05 -->
6. IF `apps/web` imports from `apps/api` (or the reverse), `features/A` imports `features/B`, or `components/ui` imports `features/` THEN dependency-cruiser SHALL report an error <!-- ARCH-06 -->
7. IF `@mf/shared-kernel` imports another `@mf/*` package or `@mf/contracts` imports anything but `zod` THEN dependency-cruiser SHALL report an error <!-- ARCH-07 -->

**Independent Test**: `pnpm --filter api test:int -- dependency-rules`.

---

### P1: Qualidade e entrega ⭐ MVP

**User Story**: Como mantenedor, quero lint, formatação, hooks de commit, Docker e CI configurados para que toda contribuição siga os padrões e rode localmente sem nuvem.

**Why P1**: RNF-MAN-07, RNF-QUA-04, RNF-POR-01, RNF-CUS-02, RNF-LEG-04, RNF-SEG-04.

**Acceptance Criteria**:

1. WHEN `pnpm lint` runs THEN ESLint (typescript-eslint `strictTypeChecked`) and Prettier SHALL pass with zero warnings across the monorepo <!-- QUAL-01 -->
2. IF code uses `any`, a non-null assertion `!` or `@ts-ignore` THEN `pnpm lint` SHALL fail <!-- QUAL-02 -->
3. IF a commit message does not follow Conventional Commits with an allowed scope (e.g. `update stuff`) THEN the `commit-msg` hook SHALL reject the commit <!-- QUAL-03 -->
4. WHEN a commit is made THEN the `pre-commit` hook SHALL run lint-staged (ESLint `--fix` and Prettier) on the staged files <!-- QUAL-04 -->
5. WHEN `pnpm verify` runs THEN it SHALL execute lint, typecheck, test, build and depcruise and exit non-zero if any fails <!-- QUAL-05 -->
6. The `.github/workflows/ci.yml` SHALL run, on every push and pull request, `pnpm install --frozen-lockfile`, `pnpm verify`, `pnpm --filter api test:int` and `pnpm --filter e2e test` on Node 24 <!-- QUAL-06 -->
7. WHEN `docker compose up` runs with no `.env` and no external credentials THEN the container SHALL apply migrations, `GET http://127.0.0.1:3000/api/health` SHALL return 200 and `/` SHALL serve the app shell <!-- QUAL-07 -->
8. The `docker-compose.yml` SHALL publish the port only on `127.0.0.1:3000`, persist `./data` as a volume and run the process as a non-root user <!-- QUAL-08 -->
9. The `.gitignore` SHALL ignore `docs/magic-formula.pdf`, `.env`, `.env.*` (except `.env.example`) and `data/` <!-- QUAL-09 -->
10. The root `README.md` SHALL document how to run with `pnpm` and Docker, the Node 24 requirement, and the personal-use warning of RNF-LEG-02 <!-- QUAL-10 -->

**Independent Test**: `pnpm verify`; `docker compose up -d && curl -fsS 127.0.0.1:3000/api/health`.

---

## Edge Cases

- IF the `data/` directory does not exist WHEN the API or the migration starts THEN the system SHALL create it.
- IF Playwright browsers are missing THEN `pnpm --filter e2e test` SHALL fail with Playwright's install hint (no silent skip).

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| MONO-01 | P1: Monorepo executável (RNF-MAN-06) | Design | Pending |
| MONO-02 | P1: Monorepo executável (RNF-MAN-02) | Design | Pending |
| MONO-03 | P1: Monorepo executável (RNF-MAN-02) | Design | Pending |
| MONO-04 | P1: Monorepo executável (RNF-MAN-06) | Design | Pending |
| MONO-05 | P1: Monorepo executável (RNF-MAN-06) | Design | Pending |
| KERN-01 | P1: Shared kernel (RNF-MAN-01) | Design | Pending |
| KERN-02 | P1: Shared kernel | Design | Pending |
| KERN-03 | P1: Shared kernel | Design | Pending |
| KERN-04 | P1: Shared kernel | Design | Pending |
| KERN-05 | P1: Shared kernel | Design | Pending |
| KERN-06 | P1: Shared kernel (RNF-PRE-01) | Design | Pending |
| KERN-07 | P1: Shared kernel (RNF-PRE-01) | Design | Pending |
| KERN-08 | P1: Shared kernel | Design | Pending |
| KERN-09 | P1: Shared kernel | Design | Pending |
| KERN-10 | P1: Shared kernel | Design | Pending |
| KERN-11 | P1: Shared kernel (RNF-PRE-01) | Design | Pending |
| KERN-12 | P1: Shared kernel (RNF-PRE-01) | Design | Pending |
| KERN-13 | P1: Shared kernel | Design | Pending |
| KERN-14 | P1: Shared kernel | Design | Pending |
| KERN-15 | P1: Shared kernel | Design | Pending |
| KERN-16 | P1: Shared kernel | Design | Pending |
| KERN-17 | P1: Shared kernel | Design | Pending |
| KERN-18 | P1: Shared kernel (RNF-QUA-01) | Design | Pending |
| API-01 | P1: API base | Design | Pending |
| API-02 | P1: API base | Design | Pending |
| API-03 | P1: API base | Design | Pending |
| API-04 | P1: API base | Design | Pending |
| API-05 | P1: API base | Design | Pending |
| API-06 | P1: API base | Design | Pending |
| API-07 | P1: API base | Design | Pending |
| API-08 | P1: API base (RNF-CON-01) | Design | Pending |
| API-09 | P1: API base | Design | Pending |
| API-10 | P1: API base | Design | Pending |
| API-11 | P1: API base | Design | Pending |
| API-12 | P1: API base (RNF-SEG-02) | Design | Pending |
| API-13 | P1: API base | Design | Pending |
| API-14 | P1: API base | Design | Pending |
| API-15 | P1: API base | Design | Pending |
| DB-01 | P1: Banco SQLite (RNF-MAN-03) | Design | Pending |
| DB-02 | P1: Banco SQLite (RNF-MAN-03) | Design | Pending |
| DB-03 | P1: Banco SQLite | Design | Pending |
| DB-04 | P1: Banco SQLite | Design | Pending |
| WEB-01 | P1: App shell (RNF-LEG-01) | Design | Pending |
| WEB-02 | P1: App shell | Design | Pending |
| WEB-03 | P1: App shell | Design | Pending |
| WEB-04 | P1: App shell (RNF-USA-02) | Design | Pending |
| WEB-05 | P1: App shell (RNF-SEG-01) | Design | Pending |
| WEB-06 | P1: App shell (RNF-USA-04) | Design | Pending |
| WEB-07 | P1: App shell (RNF-USA-03) | Design | Pending |
| WEB-08 | P1: App shell (RNF-USA-01) | Design | Pending |
| ARCH-01 | P1: Regras de arquitetura (RNF-MAN-01) | Design | Pending |
| ARCH-02 | P1: Regras de arquitetura | Design | Pending |
| ARCH-03 | P1: Regras de arquitetura | Design | Pending |
| ARCH-04 | P1: Regras de arquitetura | Design | Pending |
| ARCH-05 | P1: Regras de arquitetura | Design | Pending |
| ARCH-06 | P1: Regras de arquitetura | Design | Pending |
| ARCH-07 | P1: Regras de arquitetura | Design | Pending |
| QUAL-01 | P1: Qualidade e entrega (RNF-MAN-07) | Design | Pending |
| QUAL-02 | P1: Qualidade e entrega (RNF-MAN-07) | Design | Pending |
| QUAL-03 | P1: Qualidade e entrega | Design | Pending |
| QUAL-04 | P1: Qualidade e entrega | Design | Pending |
| QUAL-05 | P1: Qualidade e entrega (RNF-QUA-04) | Design | Pending |
| QUAL-06 | P1: Qualidade e entrega (RNF-QUA-04) | Design | Pending |
| QUAL-07 | P1: Qualidade e entrega (RNF-CUS-02, RNF-POR-01) | Design | Pending |
| QUAL-08 | P1: Qualidade e entrega (RNF-SEG-02) | Design | Pending |
| QUAL-09 | P1: Qualidade e entrega (RNF-LEG-04, RNF-SEG-04) | Design | Pending |
| QUAL-10 | P1: Qualidade e entrega (RNF-LEG-02, RNF-MAN-05) | Design | Pending |

**Coverage:** 68 total, 0 mapped to tasks, 68 unmapped ⚠️ (mapeados na fase Tasks)

---

## Sources

- `docs/requisitos/06-etapas-de-implementacao.md` §E0 - entregáveis e DoD
- `docs/requisitos/05-requisitos-nao-funcionais.md` - RNF-MAN-01/02/03/06/07, RNF-PRE-01, RNF-CUS-02, RNF-LEG-01/02/04, RNF-SEG-02/04, RNF-POR-01, RNF-QUA-04, RNF-USA-02
- `docs/adr/0001-stack-tecnologica.md` - stack, versões e pendências da E0
- `.claude/rules/*.md` - estrutura de pastas, camadas, padrões, mapeamento do tema
- `.claude/skills/design-system/DESIGN-coinbase.md` - tokens de cor, tipografia e raio (sem capturas de tela; layout fica a critério do builder)

---

## Success Criteria

- [ ] DoD da E0 cumprido: `pnpm dev` e `docker compose up` sobem API (health 200) e web com shell no tema.
- [ ] `pnpm verify` e `pnpm --filter api test:int` e `pnpm --filter e2e test` passam localmente.
- [ ] O teste de arquitetura prova que `pnpm depcruise` reprova `domain → @nestjs`.
