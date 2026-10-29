# E0 — Fundação do projeto Design

**Spec**: `.specs/features/e0-fundacao/spec.md`
**Status**: Approved

---

## Architecture Overview

Stack, camadas e pastas já estão decididas na ADR-0001 e em `.claude/rules/`. Este design decide só o que elas deixam aberto: versões (AD-001), formato de módulos (AD-002), onde ficam os pontos sem lugar no `folder-structure.md`, e como cada critério é provado.

```mermaid
flowchart LR
  subgraph packages
    SK["@mf/shared-kernel<br/>Result, Entity, AggregateRoot, ValueObject,<br/>Decimal, Money, Percentage, LocalDate,<br/>Clock, UnitOfWork, DomainEventPublisher"]
    CT["@mf/contracts<br/>HealthResponse, ProblemDetails"]
    TS["@mf/tsconfig"]
    ES["@mf/eslint-config"]
  end
  subgraph api["apps/api (NestJS 11)"]
    CFG["config/env.schema.ts"] --> SM
    SM["SharedModule (global)<br/>PrismaService · PrismaUnitOfWork (ALS)<br/>SystemClock · NestDomainEventPublisher"]
    HP["shared/presentation/http<br/>HealthController · ProblemDetailsFilter<br/>ZodValidationPipe · resultToHttp"]
    HP --> SM
  end
  subgraph web["apps/web (Vite + React 19)"]
    SHELL["app/layouts/app-shell.tsx<br/>Sidebar · Header · DisclaimerBanner"] --> HOME["features/home/pages/home-page.tsx"]
  end
  SK --> api
  CT --> api
  CT -.-> web
  web -- "/api proxy (dev)" --> api
  api -- "serve-static (prod)" --> web
  SM --> DB[("SQLite data/app.db<br/>WAL")]
```

Requisição `GET /api/health`:

```mermaid
sequenceDiagram
  participant C as Cliente
  participant H as HealthController
  participant P as PrismaService
  C->>H: GET /api/health
  H->>P: $queryRaw SELECT 1
  alt OK
    P-->>H: [ {1} ]
    H-->>C: 200 {"status":"ok","database":"up"}
  else falha
    P-->>H: throw
    H-->>C: 503 {"status":"error","database":"down"}
  end
```

---

## Code Reuse Analysis

### Existing Components to Leverage

Repositório sem código. Reuso vem de bibliotecas e geradores:

| Component | Location | How to Use |
| --- | --- | --- |
| shadcn `sidebar` (+ `sheet`, `button`, `tooltip`, `separator`, `skeleton`, `use-mobile`) | gerado em `apps/web/src/components/ui` | App shell; abaixo de 768 px o Sidebar vira Sheet. `SidebarTrigger` recebe `aria-label="Abrir menu"` por props (sem editar `ui/`) |
| `nestjs-pino` | dependência | Logs JSON + `genReqId` |
| `@nestjs/event-emitter` | dependência | Atrás de `DomainEventPublisher` |
| `@nestjs/serve-static` | dependência | `forRootAsync`, só em `production` |
| `nestjs-zod` | dependência | Só para gerar OpenAPI a partir dos schemas; o pipe é nosso (`zod-validation.pipe.ts`) para emitir Problem Details |
| dependency-cruiser `cruise()` API | dependência dev | Teste de regras de arquitetura sobre fixtures |

### Integration Points

| System | Integration Method |
| --- | --- |
| SQLite | Prisma 7 + `@prisma/adapter-better-sqlite3`; `PRAGMA journal_mode=WAL` no `onModuleInit` |
| Web ↔ API (dev) | Proxy do Vite `/api` → `http://127.0.0.1:3000` |
| Web ↔ API (prod/Docker) | API serve `apps/web/dist` com fallback SPA, exceto `/api/*` |

---

## Components

### `@mf/shared-kernel`

- **Purpose**: blocos DDD e VOs puros.
- **Location**: `packages/shared-kernel/src/{domain,result,values,time,ports}/`
- **Interfaces**:
  - `Result<T,E>`, `ok(v)`, `err(e)`; `abstract class DomainError { code; message; details? }`
  - `abstract class Entity<Id> { id; equals(other) }`; `abstract class AggregateRoot<Id> extends Entity<Id> { protected addEvent(e); pullEvents(): readonly DomainEvent[] }`; `interface DomainEvent { readonly eventName: string }`
  - `abstract class ValueObject<P> { protected props; equals(other) }` — igualdade estrutural, delegando a `equals` de membros que o tenham (ex.: `Decimal`).
  - `Decimal.fromString(s): Result<Decimal, InvalidDecimalError>`, `Decimal.fromInteger(n)`, `Decimal.ZERO`, `plus/minus/times`, `dividedBy(d): Result<Decimal, DivisionByZeroError>`, `compareTo/equals/isZero/isNegative/isPositive`, `toString()` canônico. decimal.js clonado com `precision: 34`, `rounding: ROUND_HALF_EVEN`, `toExpNeg: -9e15`, `toExpPos: 9e15`. Entrada aceita só `^-?\d+(\.\d+)?([eE][+-]?\d+)?$` (rejeita hex, `NaN`, `Infinity`, vazio).
  - `Money.brl(amount: Decimal)`, `amount`, `currency: 'BRL'`, `plus/minus(Money)`, `times(Decimal)`.
  - `Percentage.fromFraction(Decimal)`, `fraction`, `toPercentPoints(): Decimal`.
  - `LocalDate.of(y,m,d) / parse(iso): Result<LocalDate, InvalidLocalDateError>`, `plusDays`, `plusMonths` (clamp), `daysUntil(other): number`, `isBefore/isAfter/equals/compareTo`, `toString()`. Aritmética via dia-época calculado com `Date.UTC` — independe do fuso do host.
  - `interface Clock { today(): LocalDate; now(): Date }`
  - `interface UnitOfWork { run<T>(fn: () => Promise<T>): Promise<T> }`; `interface DomainEventPublisher { publishAll(events: readonly DomainEvent[]): Promise<void> }`
- **Dependencies**: `decimal.js` só.
- **Reuses**: —

> **Pasta nova a confirmar:** `UnitOfWork` e `DomainEventPublisher` são portas de aplicação usadas por todos os contextos, e a camada `application` só pode importar o próprio domínio e o shared-kernel. O `folder-structure.md` não tem lugar para portas no kernel. Proposta: `packages/shared-kernel/src/ports/` (e atualizar `folder-structure.md`).

### `@mf/contracts`

- **Purpose**: DTOs HTTP compartilhados.
- **Location**: `packages/contracts/src/common/{health.dto.ts,problem-details.ts}`
- **Interfaces**: `HealthResponseSchema = z.object({ status: z.enum(['ok','error']), database: z.enum(['up','down']) })`; `ProblemDetailsSchema = { type, title, status, detail, code, errors?: {path,message}[] }`.

### API — config

- **Location**: `apps/api/src/config/env.schema.ts`, `app-config.ts`
- **Interfaces**: `parseEnv(raw: Record<string,string|undefined>): Env` — lança `Error("Variável de ambiente inválida: PORT …")`. Variáveis: `NODE_ENV` (`development|test|production`, padrão `development`), `HOST` (`127.0.0.1`), `PORT` (3000), `DATABASE_URL` (`file:../../data/app.db`, relativo a `apps/api`), `LOG_LEVEL` (`info`), `WEB_DIST_DIR` (`../web/dist`). Só `config/` lê `process.env`.

### API — SharedModule (`apps/api/src/shared/`)

- `infrastructure/prisma/prisma.service.ts` — estende o client gerado (output `infrastructure/prisma/generated/`, ignorado no git/lint/depcruise), cria o diretório do arquivo, liga WAL no `onModuleInit`.
- `infrastructure/prisma/transaction.ts` — `PrismaUnitOfWork implements UnitOfWork` com `AsyncLocalStorage`; `prisma.client()` devolve o `tx` corrente ou o client base. Se `fn` resolve um objeto `Result` com `ok: false`, lança um sinal interno dentro do `$transaction` (rollback) e devolve o `Err` ao chamador.
- `infrastructure/clock/system-clock.ts` — `SystemClock(now = () => new Date())`, `today()` via `Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' })`.
- `infrastructure/events/nest-domain-event-publisher.ts` — `publishAll` chama `emitAsync(event.eventName, event)` em ordem.
- `presentation/http/problem-details.filter.ts` — `@Catch()` global; `HttpException` → status dela (404 → `NOT_FOUND`), `ValidationProblem` → 400 `VALIDATION_ERROR`, outros → 500 `INTERNAL_ERROR` ("Erro interno inesperado. Tente novamente; se persistir, consulte os logs."), loga o erro com stack. `Content-Type: application/problem+json`; `type` = `/problems/<code-em-kebab>`.
- `presentation/http/zod-validation.pipe.ts` — `new ZodValidationPipe(schema)`; falha → `ValidationProblem` com `errors[{path,message}]`.
- `presentation/http/result-to-http.ts` — `resultToHttp(result)`: `Ok` → valor; `Err` → `HttpException` com corpo Problem Details e status pelo sufixo do `code`.
- `presentation/http/health.controller.ts` — `GET /api/health` (excluído do versionamento URI).
- `shared.module.ts` — `@Global()`, provê `PrismaService`, `UNIT_OF_WORK`, `CLOCK`, `DOMAIN_EVENT_PUBLISHER` (tokens em `shared/shared.tokens.ts`).

### API — app

- `app.module.ts` — `ConfigModule` (validate = `parseEnv`), `LoggerModule.forRootAsync` (pino JSON, `genReqId` = header `x-request-id` ou `randomUUID()`, devolvido no header da resposta), `EventEmitterModule.forRoot()`, `ServeStaticModule.forRootAsync` (lista vazia fora de `production`; `exclude: ['/api/{*path}']`), `SharedModule`.
- `configure-app.ts` — `configureApp(app, env)`: prefixo `/api`, versionamento URI, filtro global, Swagger em `/api/docs` fora de `production`. Usado por `main.ts` e pelos testes de integração (mesmo app nos dois).
- `main.ts` — `NestFactory.create(AppModule, { bufferLogs: true })`, `configureApp`, `listen(PORT, HOST)`.

### API — testes de apoio (`apps/api/test/`)

- `fakes/fixed-clock.ts`, `fakes/in-memory-domain-event-publisher.ts`, `fakes/inline-unit-of-work.ts`.
- `integration/support/create-test-app.ts` — diretório temporário, `prisma migrate deploy`, `DATABASE_URL` temporária, `Test.createTestingModule({ imports: [AppModule] })` + `configureApp`.
- `fixtures/architecture/**` — árvores mínimas que violam cada regra (ARCH-02..07, DB-04).

### dependency-cruiser

- **Location**: `/.dependency-cruiser.cjs`; script raiz `depcruise` = `depcruise apps packages --config .dependency-cruiser.cjs`.
- Regras com caminhos não ancorados (`(^|/)src/modules/([^/]+)/domain/`), para valerem também nas fixtures. Execução real exclui `test/fixtures`, `generated/`, `dist/`, `node_modules`.
- `apps/api/test/integration/dependency-rules.int-spec.ts` chama `cruise()` com a mesma config sobre cada fixture e espera a violação nomeada.

### Web (`apps/web/src/`)

- `styles/globals.css` — Tailwind v4 `@import`, `@theme` (Inter, tipografia/raios), variáveis shadcn em hex conforme `frontend-react.md`, `--success`/`--warning`.
- `main.tsx` importa `@fontsource-variable/inter`.
- `app/router.tsx` — `createBrowserRouter`: layout `AppShell` com `/` (lazy `features/home`) e `*` → `NotFound`.
- `app/layouts/app-shell.tsx` — `SidebarProvider` + `Sidebar` (item "Início" com `aria-current="page"`), header com `SidebarTrigger aria-label="Abrir menu"` e "Fórmula Mágica B3", `DisclaimerBanner`, `<Outlet/>`.
- `components/common/disclaimer-banner.tsx` (`role="note"`, texto exato RNF-LEG-01), `components/common/not-found-state.tsx`.
- `features/home/pages/home-page.tsx` + `features/home/index.ts`.
- `index.html` — `lang="pt-BR"`, `<title>Fórmula Mágica B3</title>`.

### E2E (`apps/e2e`)

- `playwright.config.ts` — `webServer`: `pnpm --filter api dev` (espera `:3000/api/health`) e `pnpm --filter web dev` (`:5173`); só Chromium.
- `tests/app-shell.e2e.ts` — WEB-01..08 e MONO-04.

### Entrega

- `docker/Dockerfile` — multi-stage `node:24-bookworm-slim` (glibc; binário pré-compilado do better-sqlite3): build com pnpm/corepack → `pnpm deploy --filter api --prod` → runtime com usuário `node`, `WEB_DIST_DIR=/app/web`, `DATABASE_URL=file:/app/data/app.db`, `HOST=0.0.0.0` (só dentro do container), `CMD prisma migrate deploy && node dist/main.js`.
- `docker-compose.yml` — `ports: ["127.0.0.1:3000:3000"]`, `volumes: ["./data:/app/data"]`.
- `docker/smoke-test.sh` — `compose up -d --build`, espera health, confere `/` e `/api/health`, `compose down`.
- `.github/workflows/ci.yml`; script raiz `verify` = `turbo lint typecheck test build && prettier --check . && pnpm depcruise`.

---

## Data Models

Nenhuma tabela. `apps/api/prisma/schema/_base.prisma` (generator `prisma-client`, `moduleFormat = "esm"`, datasource `sqlite`) e `apps/api/prisma/migrations/00000000000000_baseline/migration.sql` (só comentário). `apps/api/prisma.config.ts` aponta `schema: "prisma/schema"`.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| Rota inexistente `/api/*` | Filtro → 404 `NOT_FOUND` | Problem Details em pt-BR |
| Exceção não prevista | Filtro → 500 `INTERNAL_ERROR`, stack só no log | Mensagem genérica sem detalhes internos |
| Entrada inválida | Pipe → 400 `VALIDATION_ERROR` + `errors[]` | Campos e mensagens |
| `Err` de domínio | `resultToHttp` → 404/409/422 | `detail` = mensagem do `DomainError` |
| Banco inacessível | Health → 503 | `database: "down"` |
| `.env` inválido | `parseEnv` lança no boot | Processo encerra com a variável inválida |

---

## Risks & Concerns

| Concern | Location | Impact | Mitigation |
| --- | --- | --- | --- |
| Node 23.5 instalado; `engine-strict` impede `pnpm install` | máquina local | Execução bloqueada | Antes da T2: `nvm install 24 && nvm use 24` (nvm disponível) |
| Nest + decorators no Vitest (esbuild não emite metadata) | `apps/api/vitest.config.ts` | DI por tipo quebra nos testes | `unplugin-swc` com `decoratorMetadata` |
| `better-sqlite3` é nativo | Docker / CI | Falha de build em imagem musl | Imagem Debian slim; CI ubuntu |
| Prisma 7 `$transaction` interativo + ALS | `transaction.ts` | Repositório usar client base fora da transação | Teste API-08 lê pelo client base após rollback |
| `pnpm deploy` no pnpm 10 exige `inject-workspace-packages` | Dockerfile | Build da imagem falha | `inject-workspace-packages=true` no `.npmrc` (ou `--legacy`); validado no smoke |

---

## Tech Decisions (only non-obvious ones)

| Decision | Choice | Rationale |
| --- | --- | --- |
| Versões | AD-001 | — |
| ESM + pacotes buildados | AD-002 | — |
| Testes unit e integração na API | Um `vitest.config.ts` com `projects` `unit` (`src/**/*.spec.ts`) e `int` (`test/integration/**/*.int-spec.ts`); `test` = `--project unit`, `test:int` = `--project int` | Proofs por arquivo rodam sem flag de config |
| Health fora de `/api/v1` | `VERSION_NEUTRAL` | DoD cita `/api/health` |
| Lugar do health e dos filtros | `src/shared/presentation/http/` | Transversal, não é bounded context |
| `configure-app.ts` | Arquivo novo na raiz de `src/` | Mesmo bootstrap em `main.ts` e nos testes |
| Prova de lint (QUAL-02) | Teste em `packages/eslint-config/src/index.spec.ts` com `ESLint.lintText` | Prova a config real |
