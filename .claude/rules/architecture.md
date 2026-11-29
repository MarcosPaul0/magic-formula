# Clean Architecture

Each bounded context in `apps/api/src/modules/<context>` has **4 layers**. **Dependencies always point inward.**

```
          ┌──────────────────────────────────────────────┐
          │ presentation  (controllers, jobs, listeners) │──┐
          └──────────────────────────────────────────────┘  │
          ┌──────────────────────────────────────────────┐  │
          │ infrastructure (Prisma, HTTP, parsers, ACL)  │──┤
          └──────────────────────────────────────────────┘  │
                              ▼                             ▼
          ┌──────────────────────────────────────────────────┐
          │ application  (use cases, queries, ports)         │
          └──────────────────────────────────────────────────┘
                              ▼
          ┌──────────────────────────────────────────────────┐
          │ domain  (aggregates, VOs, domain services)       │
          └──────────────────────────────────────────────────┘
                              ▼
                      @mf/shared-kernel
```

## Dependency rule (checked by dependency-cruiser in CI)

| Layer | MAY import | MUST NOT import |
|---|---|---|
| `domain` | `@mf/shared-kernel`, `decimal.js` (via the kernel), other files in its own `domain` | `application`, `infrastructure`, `presentation`, `@nestjs/*`, `@prisma/*`, `@mf/contracts`, `node:*` (fs, http…), `zod`, any I/O |
| `application` | `domain` of its own context, `@mf/shared-kernel` | `infrastructure`, `presentation`, `@nestjs/*`, `@prisma/*`, `@mf/contracts`, `node:*` |
| `infrastructure` | `application`, `domain`, `@mf/shared-kernel`, `@prisma/client`, I/O libraries, `@nestjs/common` (only `Injectable`/`Logger`), `modules/<other>/index.ts` (only in `adapters/`) | `presentation` |
| `presentation` | `application`, `@mf/contracts`, `@mf/shared-kernel`, `@nestjs/*` | `infrastructure` (except via DI), `domain` directly (use read models and presenters; domain error types are allowed) |
| `<context>.module.ts` | everything in its own context | internal details of another context |

### Between contexts
- A context accesses another **only** through `modules/<other>/index.ts`, which is the public API: a *facade* and plain data types.
- Consumption happens **only** in `infrastructure/adapters/*.adapter.ts`, which implements a **port** of the consumer's `application` (anti-corruption layer).
- Composition is the one exception: `<context>.module.ts` may import `modules/<other>/index.ts` to wire the Nest module and the facade into the adapter, with no use of it beyond that.
- Importing another context's `domain/` or reading another context's tables through Prisma is **forbidden**.
- Asynchronous communication uses **domain events** (see [ddd.md](ddd.md)).

### In the front-end
- `features/A` does **not** import from `features/B`. Shared code goes to `components/common` or `lib`.
- `components/ui` (shadcn) imports nothing from `features`.
- API access happens **only** through `features/*/api` via `lib/api-client.ts`.

### Packages
- `@mf/shared-kernel` depends on no other monorepo package.
- `@mf/contracts` depends only on `zod`.
- `apps/web` **never** imports from `apps/api` (and vice versa). Anything that must be shared goes to `packages/`.

## Responsibility of each layer

### `domain`
- Magic Formula business rules: formulas from [03-especificacao-dos-calculos](../../docs/requisitos/03-especificacao-dos-calculos.md), invariants and policies.
- **Pure and deterministic** code: no `Date.now()`, `Math.random()`, I/O or logging. Time comes in as a parameter (`LocalDate`) or through the `Clock` port in the application.
- Expected errors return `Result.err(new XxxError())`. Use `throw` only for programming violations (bugs).

### `application`
- Orchestrates use cases: loads aggregates through repositories, calls the domain, persists and publishes events.
- Defines **ports** (interfaces) for everything external: `FundamentalsProvider`, `RankingProvider`, `Clock`, `DomainEventPublisher`, `UnitOfWork`, `Notifier`, `FileExporter`.
- Classes **without Nest decorators**. Injection is done in `<context>.module.ts` with `useFactory`:
  ```ts
  {
    provide: CreatePortfolioPlanUseCase,
    useFactory: (repo: PortfolioPlanRepository, clock: Clock, events: DomainEventPublisher) =>
      new CreatePortfolioPlanUseCase(repo, clock, events),
    inject: [PORTFOLIO_PLAN_REPOSITORY, CLOCK, DOMAIN_EVENT_PUBLISHER],
  }
  ```
- **Light CQRS:**
  - *Use cases* (commands) change state through aggregates.
  - *Queries* only read and may use optimized infrastructure *readers*, which return read models without going through aggregates.
- One transaction per use case, through the `UnitOfWork` port.

### `infrastructure`
- Implements the ports: Prisma repositories with explicit **mappers**, CVM/B3/BCB gateways, exporters, cross-context adapters.
- The only place where external formats appear (CVM account codes, COTAHIST layout, SGS JSON). The rest of the system knows only the domain model (**ACL**).
- Decimals: `TEXT` in the database ⇄ `Decimal` in the domain, always converted in the mapper.

### `presentation`
- **Thin** controllers: validate input with the Zod schema from `@mf/contracts`, build the command/query, call the use case and convert the `Result` to HTTP through the presenter.
- Errors are mapped to **RFC 9457 (Problem Details)** by `result-to-http.ts` and `problem-details.filter.ts`.
- Jobs (`@Cron`) and listeners (`@OnEvent`) are also *driving adapters* and only delegate to the application.

## Request flow (example: generating a tranche recommendation)

```
POST /api/portfolio-plans/:id/tranches/:n/recommendation
  → TranchesController           (presentation)  validates params with contracts
  → GenerateTrancheRecommendationUseCase (application)
      → PortfolioPlanRepository.findById         (port → Prisma)
      → RankingProvider.latestAsOf(date)         (port → adapter → screening/index.ts)
      → plan.recommendTranche(n, ranking, prices) (domain: TrancheSelectionPolicy + QuantitySizer)
      → repo.save(plan); events.publish(plan.pullEvents())
  ← Result<TrancheRecommendationReadModel, DomainError>
  → TrancheRecommendationPresenter → TrancheRecommendationDto (contracts) → 200 / 409 / 422
```

## Checklist before opening a PR
- [ ] `pnpm depcruise` passes (no outward arrows).
- [ ] No `@nestjs`, `@prisma` or `zod` in `domain/` or `application/`.
- [ ] Every new book rule lives in the `domain`, with a test and a reference to the requirement.
- [ ] Controllers have no business rules, only input/output orchestration.
