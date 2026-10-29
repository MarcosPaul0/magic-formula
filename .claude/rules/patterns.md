# Design patterns

Use the patterns below **exactly as described here**, to keep the code uniform. Do not introduce a new pattern without recording an ADR.

## Result instead of exceptions for expected errors

```ts
// @mf/shared-kernel
export type Result<T, E extends DomainError = DomainError> = Ok<T> | Err<E>;
export const ok = <T>(value: T): Ok<T> => ({ ok: true, value });
export const err = <E extends DomainError>(error: E): Err<E> => ({ ok: false, error });
```

- The domain and the application **return** `Result`.
- `throw` is reserved for bugs and unexpected infrastructure failures, which the global filter converts to 500.
- `DomainError` has a stable `code` (`PORTFOLIO_INVALID_SIZE`), a `message` in pt-BR and optional `details`.
- The presenter maps `code` to the HTTP status: 404 for *not found*, 409 for state conflict, 422 for a violated rule.

## Value Object with a validated factory

```ts
export class TargetPortfolioSize extends ValueObject<{ value: number }> {
  static readonly MIN = 20; // p. 102
  static readonly MAX = 30;
  private constructor(props: { value: number }) { super(props); }
  static create(value: number): Result<TargetPortfolioSize, InvalidPortfolioSizeError> {
    if (!Number.isInteger(value) || value < this.MIN || value > this.MAX) {
      return err(new InvalidPortfolioSizeError(value));
    }
    return ok(new TargetPortfolioSize({ value }));
  }
  get value(): number { return this.props.value; }
}
```

## Aggregate with events

- `AggregateRoot<Id>` provides `addEvent()` and `pullEvents()`.
- Use `create()` for creation (validates and emits an event) and `restore()` for rehydration (no creation validation and no events).

## Use case (Command)

```ts
export class ConfirmPurchaseUseCase {
  constructor(
    private readonly plans: PortfolioPlanRepository,
    private readonly uow: UnitOfWork,
    private readonly events: DomainEventPublisher,
  ) {}

  async execute(cmd: ConfirmPurchaseCommand): Promise<Result<void>> {
    return this.uow.run(async () => {
      const plan = await this.plans.findById(cmd.planId);
      if (!plan) return err(new PlanNotFoundError(cmd.planId));
      const result = plan.confirmPurchase(cmd.toDomain());
      if (!result.ok) return result;
      await this.plans.save(plan);
      await this.events.publishAll(plan.pullEvents());
      return ok(undefined);
    });
  }
}
```

- Each use case has **one public method**, `execute`.
- The command is a plain, immutable object whose shape has already been validated by the presentation.
- The use case does **not** format output for HTTP.

## Query + Reader (light CQRS)

- `GetRankingHandler.execute(query)` calls a `RankingReader` (port), which returns a **read model** ready for the screen.
- The reader may use SQL or Prisma directly, with joins within its **own** context.

## Repository + Mapper

- The mapper has two pure functions: `toDomain(row): Aggregate` (uses `restore`) and `toPersistence(agg): Prisma.XCreateInput`.
- Decimal ⇄ `TEXT`: `Decimal.fromString(row.value)` and `agg.value.toString()`.

## Ports & Adapters (Hexagonal)

- A port is an interface in `application/ports` with a `Symbol` token in `<context>.tokens.ts`.
- The adapter lives in `infrastructure`. For each outbound port, also create a **fake** in `apps/api/test/fakes` for unit tests.

## Anti-Corruption Layer

Use this pattern whenever external data enters the domain:

| Source | ACL | Domain output |
|---|---|---|
| CVM CSV (accounts `3.05`, `1.02.03`…) | `infrastructure/gateways/cvm/cvm-statement.translator.ts` + `cvm-account-codes.ts` | `FinancialStatement` with named lines (`ebit`, `fixedAssets`…) |
| COTAHIST | `gateways/b3/cotahist.parser.ts` + `cotahist-quote.translator.ts` | `Quote` |
| BCB SGS | `gateways/bcb/sgs-cdi.translator.ts` | `BenchmarkPoint` |
| Another context | `adapters/<source>-<port>.adapter.ts` | The consumer port's types |

Account codes, layout positions and column names **exist only inside the ACL**.

## Specification

The universe filters (U1–U10) follow this pattern. Each filter is a class with `isSatisfiedBy(candidate): boolean` and `reason: ExclusionReason`. `UniverseFilter` applies the specifications **in the defined order** and records the first exclusion reason.

## Strategy / Policy

Rules with configurable variations, for example:
- `RollOverPolicy` (`keep-if-still-top` × `always-sell`);
- `TaxRegimePolicy` (`BR` × `US_DIDACTIC`);
- `WorkingCapitalPolicy` (`floor-at-zero` × `raw`);
- `SectorExclusionSource` (`B3` × `CVM`).

The strategy is chosen by the parameters stored in the aggregate or snapshot, never by scattered `if`s.

## Factory

Use a factory when creation is complex, such as `TrancheScheduleFactory.build(settings, startDate, calendar)`. It returns `Result<Tranche[]>`.

## Unit of Work

The `UnitOfWork.run(fn)` port opens a Prisma transaction (`$transaction`), and repositories use the current context's transactional client through `AsyncLocalStorage`.

## Test builders

Use fluent builders in `apps/api/test/builders`, such as `aPortfolioPlan().withSize(28).withInterval(3).build()`. Do not assemble domain objects by hand in tests.

## Front-end

| Pattern | Usage |
|---|---|
| **Container / Presentational** | `pages/` fetches data with hooks and passes props to `components/` with no I/O |
| **Query hooks per use case** | `useRanking(asOf)`, `useConfirmPurchase()`, with keys centralized in `query-keys.ts` |
| **Schema-first forms** | `useForm({ resolver: zodResolver(CreatePlanRequestSchema) })` with the schema from `@mf/contracts` |
| **Composition** | Composition of shadcn primitives (`Card`, `Table`, `Dialog`). Avoid boolean props that switch the layout |
| **Variants (cva)** | Visual variations through `class-variance-authority`, never long inline conditional classes |

## Forbidden anti-patterns

- Business rules in a controller, React component, mapper or SQL.
- *Anemic domain model*: entities with only getters and setters, with the rule in a generic "service".
- Generic repository (`BaseRepository<T>` with `findWhere(any)`).
- `Utils` or `Helpers` classes in the domain. Name the concept.
- `any`, `as unknown as`, `!` (non-null assertion) and `@ts-ignore`. If something is truly unavoidable, use `@ts-expect-error` with a justification.
- Importing `@prisma/client` outside `infrastructure/persistence`.
- `number` for money or percentages in the domain.
- `new Date()` in the domain. Use `Clock` in the application and `LocalDate` in the domain.
