---
paths:
  - "apps/api/**"
  - "packages/shared-kernel/**"
  - "packages/contracts/**"
---

# Back-end — NestJS (`apps/api`)

Also follow [architecture.md](architecture.md), [ddd.md](ddd.md) and [patterns.md](patterns.md).

## Nest modules = bounded contexts
- Each context has a `<context>.module.ts`, which is the **only** file in the context that knows about Nest besides controllers, jobs, listeners and adapters.
- The module exports **only** the public facade (`ScreeningFacade`), which is also re-exported from `index.ts`.
- `application` providers are registered with `useFactory` + `inject` (`Symbol` tokens). Application classes do not use `@Injectable()`.
- Repositories and adapters may use `@Injectable()` and are registered with `{ provide: TOKEN, useClass: Impl }`.
- `SharedModule` (global) provides `PrismaService`, `UNIT_OF_WORK`, `CLOCK`, `DOMAIN_EVENT_PUBLISHER`, `HTTP_DOWNLOADER` and `FILE_STORAGE`.

## HTTP
- The global prefix is `/api`, and versioning is by URI (`/api/v1/...`).
- Use plural, kebab-case REST routes: `/api/v1/portfolio-plans/:planId/tranches/:trancheNumber/recommendation`.
- Validate input with `ZodValidationPipe` and the schema from `@mf/contracts`. Do not use `class-validator` or decorator-based DTOs.
- The output is always a `@mf/contracts` DTO produced by the presenter. Never return an entity or a Prisma model.
- Decimals travel as `string` (`"0.2345"`), and business dates as `"YYYY-MM-DD"`.
- Errors follow `application/problem+json` (RFC 9457) with `type`, `title`, `status`, `detail` and `code` (the same `code` as the `DomainError`).
- OpenAPI docs live at `/api/docs` (only in development or behind a flag).
- Uploads use `multipart/form-data` with `FileInterceptor` and size limits. The file is saved to `data/raw/` before being processed (RNF-SEG-03).

## Persistence (Prisma)
- Use one `.prisma` file per context in `prisma/schema/`. Tables are prefixed with the context: `@@map("screening_ranking_snapshot")`.
- Decimal columns are `String` in Prisma (`TEXT` in SQLite), and the mapper converts them. Business dates are `String` `YYYY-MM-DD`.
- There are no Prisma relations (FKs) between tables of different contexts. References are by ID only.
- Migrations are created with `pnpm --filter api prisma migrate dev --name <description>`. Never edit an already applied migration.
- Use `PrismaService` only in `infrastructure/persistence` and `shared/infrastructure/prisma`.

## Ingestion (market-data)
- Stream end to end (`yauzl` → `iconv-lite` → `csv-parse` / `readline`), without loading whole files into memory (RNF-DES-02).
- Filter the needed accounts in the stream (list in `cvm-account-codes.ts`).
- Each import runs in a `UnitOfWork`, is idempotent by hash (sha256) and is recorded in `DataImport`.
- The parser validates the header and layout before writing (RNF-CON-03). If the layout is invalid, return a `Result.err` with the expected column or field.
- Downloads use `HttpDownloader` with `User-Agent: magic-formula/<version>`, an interval ≥ 1 s per host and `If-None-Match`/`If-Modified-Since`.

## Jobs, events and config
- `@Cron` jobs live in `presentation/jobs` and only call a use case. The schedule is configurable via env and can be disabled (RF-ING-10).
- `@OnEvent('portfolio.purchase-confirmed')` listeners live in `presentation/listeners` and delegate to `application/event-handlers`. Event names follow the `<context>.<kebab-event>` pattern.
- Configuration is validated by Zod at boot (`config/env.schema.ts`). Never read `process.env` outside `config/`.

## Logs
- Use `nestjs-pino` with JSON and `requestId`. Log: import start and end (file, records, duration), ranking calculation (asOf, n, ms) and errors.
- Do not log the user's portfolio values at `info` level (RNF-MAN-04).

## Scripts (`apps/api/package.json`)
`dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:int`, `prisma:migrate`, `prisma:generate`, `cli` (nest-commander: `import`, `recalculate-ranking`).
