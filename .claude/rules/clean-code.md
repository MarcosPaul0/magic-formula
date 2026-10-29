# Clean Code

## Names
- **Code in English; UI text and error messages in pt-BR.** Use the ubiquitous language terms in [ddd.md](ddd.md).
- Names reveal intent: `trancheAnniversary`, not `d2`; `isEligibleForPurchase`, not `check`.
- Booleans start with `is`, `has`, `can` or `should`. Functions are verbs (`calculateEarningsYield`); classes and types are nouns.
- Do not use abbreviations, except established domain acronyms: `ebit`, `ev`, `roc`, `ttm`, `cnpj`, `cdi`.
- Constants that come from the book carry the reference (keep the `Livro p. N` marker in Portuguese):
  ```ts
  /** Livro p. 104, Passo 4: lotes de 5 a 7 ações. */
  export const MIN_TRANCHE_SIZE = 5;
  ```

## Functions
- Each function does one thing and has up to ~20 lines. Beyond that, extract functions named after concepts.
- Use at most 3 parameters. Beyond that, pass a typed object.
- Prefer pure functions. Side effects only at the edges (infrastructure and presentation).
- Use *early return* instead of nested `if`s. Do not use `else` after `return`.
- Do not use boolean parameters that change behavior (`calculate(x, true)`). Create two functions or use a strategy.

## Classes
- Single responsibility (SRP). One aggregate, one use case, one adapter.
- Dependencies come in through the constructor (DIP) as interfaces and `readonly`.
- Prefer composition over inheritance. Inheritance is only allowed for the shared-kernel building blocks (`Entity`, `ValueObject`, `AggregateRoot`).
- Follow the Law of Demeter: `plan.activePositions()`, not `plan.positions.filter(p => p.status.isActive())` outside the aggregate.

## Types
- Use `strict` everywhere. Forbidden: `any`, `!`, `as` to "silence" the compiler, and `@ts-ignore`.
- Prefer *discriminated unions* over flags (`{ kind: 'sell' } | { kind: 'keep' }`).
- Use `readonly` by default on properties and arrays.
- Use nominal types for IDs (`type PlanId = Brand<string, 'PlanId'>`).
- Types inferred from Zod schemas (`z.infer`) only in `@mf/contracts` and in presentation. The domain has its own types.

## Errors
- Expected errors are returned as `Result` (see [patterns.md](patterns.md)). Exceptions are only for exceptional cases.
- Never swallow errors (`catch {}`). Handle the error, enrich and rethrow it, or log it with context.
- User-facing error messages are in pt-BR and say **what to do** ("Tamanho da carteira deve estar entre 20 e 30 ações (livro p. 102)").

## Comments
- A good name replaces a comment. Comment **why**, never **what**.
- Mandatory comments are used only for:
  - (1) references to the book or a requirement (`// RF-CAR-05, livro p. 104`);
  - (2) **[Adaptação B3]** decisions (B3-specific adaptations not in the book; keep the marker verbatim);
  - (3) workarounds for external limitations (CVM layout, library bug).
- Do not leave commented-out code or a `TODO` without an issue (`// TODO(#42): ...`).

## Formatting
- Prettier is the single source of truth (width 100, single quotes, semicolons, *trailing commas*).
- Import order: node, external, `@mf/*` and relative. Use `import type` for types.
- ESLint must pass **with no warnings** in CI.

## Numbers and dates
- Money and percentages use `Decimal`, `Money` or `Percentage`. Do not use `0.1 + 0.2`.
- Round only in presentation, or where the specification says so (quantities with `floor`).
- Business dates use `LocalDate` (no time). Technical timestamps (`createdAt`) use UTC `Date`, only in infrastructure.

## Simplicity
- YAGNI: implement what the requirement asks for, without generalizing "for the future".
- DRY with care: only abstract after the third repetition **with the same reason to change**.
- KISS: the simplest solution that satisfies the tests and the architecture.
- *Boy scout rule*: leave the file a little better than you found it, without mixing a large refactor with a feature in the same commit.
