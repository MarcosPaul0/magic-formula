# E0 — Fundação do projeto verification

**Verdict**: FAIL
**Mutations**: 3 - probed C21, C55, C35
**Proofs**: `proofs.md` at b281f15
**Verifier**: independent sub-agent (author != verifier)
**Round 2**: `check_proofs.py --mutations` at e57318b: 74 pass, 0 fail, mutations 3 killed; `validate_verification.py` exit 0. The first run of the round failed C64 once, with the output discarded and no cause found; `docker/smoke-test.sh` then passed 4 runs alone and the full rerun.

## Mutations injected

| Mutation | Location | Killed |
| --- | --- | --- |
| C21 plusDays reads the host-local day instead of the UTC day | `packages/shared-kernel/src/values/local-date.ts:48` | yes |
| C55 presentation may import another context's index.ts | `.dependency-cruiser.cjs:139` | no |
| C35 API listens on every interface, ignoring HOST | `apps/api/src/main.ts:14` | no |

## Own examples (run at b281f15, throwaway, not committed)

- `Decimal.fromString("1e9999999999999999")` returns `Ok`, and `toString()` returns `"Infinity"`. `Decimal.fromString("1e9000000000000000")` squared also gives `"Infinity"`. Breaks KERN-07 and KERN-08 (finding 3).
- `LocalDate.parse("2026-10-28").plusMonths(0.5)` gives `"2026-10.5-28"`. `LocalDate.parse("9999-12-31").plusDays(1)` gives `"10000-01-01"`, which `parse` rejects (finding 4).
- In production, `GET /api`, `/api/`, `/api/v1` and `/api/docs` return 404 `application/problem+json`, and `/apix` falls back to the SPA. API-15 holds.
- `Money("1.0").equals(Money("1"))` is true, and `Percentage(-1.5)` gives `-150` points. KERN-11 and KERN-12 hold.

## Findings

| Finding | Evidence | Fix | Closed |
| --- | --- | --- | --- |
| ARCH-05: the rule "imports `index.ts` from outside `infrastructure/adapters/`" is proved only for a source in `application/`. Exempting `presentation/` (or any other non-adapter layer) stays green | mutation `pathNot` passing to exempt `presentation` as well as `adapters` not killed; `apps/api/test/integration/dependency-rules.int-spec.ts:133-140` has a single fixture (`cross-context-index-outside-adapters`, from `application/use-cases`). In the mutated config, no other rule catches `modules/a/presentation/* -> modules/b/index.ts` | add fixtures where `presentation/`, `domain/` and `infrastructure/persistence/` import `modules/other/index.ts`, each expecting `cross-context-only-from-adapters` | 24276df |
| API-12: the proof checks only the Zod default `HOST=127.0.0.1`, not where the API listens. Dropping `env.HOST` from `app.listen` makes it listen on every interface, and every check stays green | mutation `app.listen(env.PORT, env.HOST) -> app.listen(env.PORT)` not killed; `apps/api/src/config/env.schema.spec.ts:31` asserts `parseEnv({}).HOST` only. `main.ts:14` is not reached by any test | extract the bootstrap (`createApp(env)` + listen) from `main.ts` and add an integration test that boots it with no `HOST` and asserts `server.address().address === '127.0.0.1'` | bdfe9e0 |
| KERN-07/KERN-08: `Decimal` can hold `Infinity`. `fromString("1e9999999999999999")` returns `Ok`, and `toString()` returns `"Infinity"`, which is not canonical plain notation and fails `fromString` on round-trip. Overflow in `times` produces it too | `packages/shared-kernel/src/values/decimal.ts:29-31`: the regex accepts any exponent, and decimal.js overflows past `maxE` to `Infinity` | in `fromString`, return `Err DECIMAL_INVALID` when the parsed value is not finite (and bound the exponent so `toFixed` cannot emit a huge string); add the example to the KERN-08 test | 8afaa44 |
| KERN-13/KERN-14: `LocalDate` arithmetic can build dates that `of`/`parse` reject. `plusMonths(0.5)` gives `"2026-10.5-28"`, and `9999-12-31`.`plusDays(1)` gives `"10000-01-01"`. The VO invariant (every `LocalDate` is a valid ISO date that round-trips) breaks | `packages/shared-kernel/src/values/local-date.ts:43` and `:53` call the private constructor with no validation; `Number.isInteger` is not checked on `days`/`months` | throw `RangeError` on a non-integer `days`/`months` (as `Decimal.fromInteger` does), and on a result outside years 1–9999; add tests | 553c5ec |
