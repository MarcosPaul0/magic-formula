# Folder structure

**pnpm + Turborepo** monorepo. Every folder has a single purpose. Before creating a file, find where it belongs here. If there is no place for it, **ask** instead of inventing a new folder.

## Root

```
magic-formula/
├── apps/
│   ├── api/                    # NestJS back-end
│   ├── web/                    # Vite + React + shadcn/ui front-end
│   └── e2e/                    # Playwright
├── packages/
│   ├── shared-kernel/          # @mf/shared-kernel — DDD building blocks + common VOs
│   ├── contracts/              # @mf/contracts — Zod schemas for the HTTP DTOs
│   ├── tsconfig/               # @mf/tsconfig
│   └── eslint-config/          # @mf/eslint-config
├── docs/
│   ├── requisitos/             # requirements document (functional source of truth)
│   ├── adr/                    # Architecture Decision Records (NNNN-title.md)
│   └── magic-formula.pdf       # the book (DO NOT commit — it is in .gitignore)
├── docker/Dockerfile
├── data/                       # runtime: app.db and raw/ (in .gitignore)
├── .claude/{rules,skills}/
├── .dependency-cruiser.cjs
├── docker-compose.yml
├── turbo.json
├── pnpm-workspace.yaml
├── package.json                # global scripts: dev, build, lint, typecheck, test, depcruise
├── AGENTS.md
└── CLAUDE.md                   # imports AGENTS.md
```

## `apps/api` — back-end

```
apps/api/
├── prisma/
│   ├── schema/                 # one file per bounded context + base
│   │   ├── _base.prisma        # generator + datasource
│   │   ├── market-data.prisma
│   │   ├── screening.prisma
│   │   └── portfolio.prisma …
│   └── migrations/
├── src/
│   ├── main.ts                 # bootstrap (pino, CORS, /api prefix, swagger, serve-static)
│   ├── app.module.ts           # imports the context modules and SharedModule
│   ├── config/                 # env.schema.ts (Zod), app-config.ts
│   ├── shared/                 # cross-cutting infrastructure (NOT a shared domain)
│   │   ├── infrastructure/
│   │   │   ├── prisma/         # prisma.service.ts, transaction.ts (UnitOfWork)
│   │   │   ├── events/         # nest-domain-event-publisher.ts
│   │   │   ├── clock/          # system-clock.ts
│   │   │   ├── http/           # http-downloader.ts (fetch + p-retry + ETag)
│   │   │   └── files/          # zip-reader.ts, latin1-line-reader.ts, file-storage.ts
│   │   ├── presentation/
│   │   │   └── http/           # problem-details.filter.ts, zod-validation.pipe.ts, result-to-http.ts
│   │   └── shared.module.ts
│   └── modules/
│       ├── market-data/
│       ├── screening/
│       ├── portfolio/
│       ├── review-calendar/
│       ├── performance/
│       ├── backtesting/
│       ├── notifications/
│       └── identity/
└── test/
    ├── fixtures/{cvm,b3,bcb}/  # reduced real samples (RNF-QUA-03)
    ├── fakes/                  # in-memory repositories, FixedClock, fake ports
    ├── builders/               # test data builders (aCompany(), aPlan()…)
    └── integration/            # tests with Nest TestingModule + temporary SQLite
```

### Anatomy of a bounded context (`apps/api/src/modules/<context>/`)

```
<context>/
├── domain/
│   ├── model/                  # aggregates and entities: portfolio-plan.aggregate.ts, tranche.entity.ts
│   ├── value-objects/          # target-portfolio-size.vo.ts, review-interval.vo.ts
│   ├── services/               # pure domain services: tranche-schedule.factory.ts
│   ├── policies/               # pluggable rules (Strategy/Specification): roll-over.policy.ts
│   ├── events/                 # purchase-confirmed.event.ts
│   ├── errors/                 # invalid-portfolio-size.error.ts
│   └── repositories/           # INTERFACES: portfolio-plan.repository.ts
├── application/
│   ├── use-cases/              # commands (change state)
│   │   └── create-portfolio-plan/
│   │       ├── create-portfolio-plan.command.ts
│   │       ├── create-portfolio-plan.use-case.ts
│   │       └── create-portfolio-plan.use-case.spec.ts
│   ├── queries/                # queries (read-only)
│   │   └── get-next-action/{get-next-action.query.ts, get-next-action.handler.ts, *.spec.ts}
│   ├── ports/                  # outbound interfaces + tokens: ranking-provider.port.ts
│   ├── event-handlers/         # reactions to events from other contexts
│   └── read-models/            # query return types
├── infrastructure/
│   ├── persistence/
│   │   ├── prisma-portfolio-plan.repository.ts
│   │   ├── portfolio-plan.mapper.ts         # Prisma ⇄ domain
│   │   └── prisma-get-next-action.reader.ts # read model straight from the database (light CQRS)
│   ├── adapters/               # port implementations (ACL for other contexts/services)
│   │   └── screening-ranking-provider.adapter.ts
│   ├── gateways/               # market-data only: cvm/, b3/, bcb/ (download + parsers)
│   └── exporters/              # xlsx, pdf, ics
├── presentation/
│   ├── http/
│   │   ├── portfolio-plans.controller.ts
│   │   └── presenters/portfolio-plan.presenter.ts  # domain/read model → @mf/contracts DTO
│   ├── jobs/                   # crons (@nestjs/schedule) → call use cases
│   └── listeners/              # @OnEvent → delegate to application/event-handlers
├── <context>.module.ts         # composition: providers with useFactory, port bindings
├── <context>.tokens.ts         # injection Symbols for ports/repositories
└── index.ts                    # the context's PUBLIC API (facade + public types). Nothing else is importable from outside
```

Not every context uses every folder. **Do not create empty folders.**

## `apps/web` — front-end

```
apps/web/
├── components.json             # shadcn CLI configuration
├── index.html
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── app/
    │   ├── providers.tsx       # QueryClientProvider, ThemeProvider, Toaster
    │   ├── router.tsx          # lazy routes per feature
    │   └── layouts/            # app-shell.tsx (sidebar + header + DisclaimerBanner)
    ├── features/               # one folder per business feature
    │   ├── home/               # "Próxima ação" / next action (RF-REV-02)
    │   ├── data-import/        # RF-ING-07/09
    │   ├── ranking/            # RF-RNK-*
    │   ├── company-detail/     # RF-IND-05
    │   ├── portfolio-plan/     # RF-CAR-01/02
    │   ├── tranche/            # RF-CAR-03/04/05
    │   ├── review-calendar/    # RF-REV-*
    │   ├── performance/        # RF-ACO-*
    │   ├── backtest/           # RF-BKT-*
    │   └── settings/           # RF-CFG-*
    │       └── <feature>/
    │           ├── api/        # queries.ts, mutations.ts (TanStack Query) + query-keys.ts
    │           ├── components/ # feature components
    │           ├── hooks/
    │           ├── pages/      # route components (thin)
    │           ├── lib/        # pure feature functions
    │           └── index.ts    # exports only the routes/pages and what is needed
    ├── components/
    │   ├── ui/                 # GENERATED by the shadcn CLI — only adjust via theme/variants
    │   └── common/             # DataTable, PageHeader, MoneyText, PercentText, BookReference, DisclaimerBanner
    ├── lib/
    │   ├── api-client.ts       # typed fetch with @mf/contracts
    │   ├── query-client.ts
    │   ├── format.ts           # Intl pt-BR (currency, %, date)
    │   └── utils.ts            # cn()
    ├── styles/globals.css      # Tailwind v4 + design system tokens → shadcn variables
    └── test/                   # Vitest setup, MSW handlers, render helpers
```

## `packages/*`

```
packages/shared-kernel/src/
├── domain/        # entity.ts, aggregate-root.ts, value-object.ts, domain-event.ts, domain-error.ts
├── result/        # result.ts (Ok/Err), guard.ts
├── values/        # decimal.ts, money.ts, percentage.ts, local-date.ts, cnpj.ts, ticker.ts
├── time/          # clock.ts (interface)
├── ports/         # unit-of-work.ts, domain-event-publisher.ts (application ports shared by every context)
└── index.ts

packages/contracts/src/
├── <context>/     # e.g. screening/ranking.dto.ts, portfolio/create-plan.dto.ts
├── common/        # decimal-string.ts, local-date-string.ts, pagination.ts, problem-details.ts
└── index.ts
```

## File naming conventions

| Type | Suffix | Example |
|---|---|---|
| Aggregate | `.aggregate.ts` | `portfolio-plan.aggregate.ts` |
| Entity | `.entity.ts` | `position.entity.ts` |
| Value Object | `.vo.ts` | `earnings-yield.vo.ts` |
| Domain service | `.service.ts` / `.factory.ts` / `.policy.ts` / `.specification.ts` | `magic-formula-ranker.service.ts` |
| Domain event | `.event.ts` | `ranking-calculated.event.ts` |
| Domain error | `.error.ts` | `invalid-tranche-size.error.ts` |
| Repository interface | `.repository.ts` | `ranking-snapshot.repository.ts` |
| Repository implementation | `prisma-*.repository.ts` | `prisma-ranking-snapshot.repository.ts` |
| Use case | `.use-case.ts` + `.command.ts` | `calculate-ranking.use-case.ts` |
| Query | `.handler.ts` + `.query.ts` | `get-ranking.handler.ts` |
| Port | `.port.ts` | `fundamentals-provider.port.ts` |
| Adapter | `.adapter.ts` | `market-data-fundamentals.adapter.ts` |
| Mapper | `.mapper.ts` | `ranking-snapshot.mapper.ts` |
| Controller / Presenter | `.controller.ts` / `.presenter.ts` | `ranking.controller.ts` |
| Unit test | `.spec.ts` (next to the file) | `tranche-schedule.factory.spec.ts` |
| Integration test | `.int-spec.ts` (in `test/integration`) | `import-itr.int-spec.ts` |
| React component | `kebab-case.tsx`, `PascalCase` export | `ranking-table.tsx` → `RankingTable` |
| Hook | `use-*.ts` | `use-ranking.ts` |

All files use **kebab-case**. Use **one main export per file**.
