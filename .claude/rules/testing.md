# Testing

## Pyramid and tools

| Level | Where | Tool | Scope |
|---|---|---|---|
| Unit — domain | `*.spec.ts` next to the file in `domain/` | Vitest | Formulas, VOs, aggregates, policies. **No mocks**, only real objects and builders |
| Unit — application | `*.spec.ts` in `application/` | Vitest + fakes from `apps/api/test/fakes` | Use case orchestration with an in-memory repository, `FixedClock` and a fake publisher |
| Parser contract (ACL) | `infrastructure/gateways/**/*.spec.ts` | Vitest + `test/fixtures` | Reduced real CVM and COTAHIST files |
| Integration | `apps/api/test/integration/*.int-spec.ts` | Vitest + `@nestjs/testing` + supertest + temporary SQLite | Endpoint → database → response, migrations, transactions |
| Front — components | `*.test.tsx` | Vitest + Testing Library + MSW | Screen states, forms, basic accessibility |
| E2E | `apps/e2e/tests/*.e2e.ts` | Playwright | Critical flows: import data → ranking → create plan → recommendation → confirm purchase |

## Rules
- **TDD in the domain**: write the test from the requirement's acceptance criterion before the implementation.
- Name tests with the requirement ID in the `describe` and an English description in the `it`:
  ```ts
  describe('RF-CAR-02 TrancheScheduleFactory', () => {
    it('builds 5 tranches of 6 every 2 months for N=30, k=2', () => { ... });
  });
  ```
- Use AAA (Arrange, Act, Assert) with a blank line between the blocks. Each test checks one behavior.
- Tests are deterministic: no network, real clock or order dependency. Use `FixedClock` and `LocalDate.of(...)`.
- Do not test implementation details. Test public behavior (aggregate methods, the use case's `execute`).
- Use builders (`aRankedCompany()`, `aPortfolioPlan()`), not repeated object literals.
- Every bug fix starts with a test that reproduces the bug.

## Mandatory reference cases (RNF-QUA-02)

| Case | Source |
|---|---|
| Ranking without and with ties | [03 §3](../../docs/requisitos/03-especificacao-dos-calculos.md) |
| Companies A and B (EY = 16.67%) | Book p. 126 |
| LTM EBIT: DFP, ITR Q1, Q2 and Q3 | [03 §2.1](../../docs/requisitos/03-especificacao-dos-calculos.md) |
| Tranches: N=30/k=2 → 5×6; N=28/k=3 → 4×7; N=30/k=3 → error | [03 §4.2](../../docs/requisitos/03-especificacao-dos-calculos.md) |
| COTAHIST WEGE3 2026-10-27 → R$ 46.16, volume R$ 1,003,920,441.00 | [02 §2](../../docs/requisitos/02-fontes-de-dados.md) |
| WEG Q2 2026 account 3.05 → R$ 3,805,395 thousand | [03 §2.1](../../docs/requisitos/03-especificacao-dos-calculos.md) |
| Point-in-time: a document with `receivedAt` > asOf is ignored | RNF-PRE-03 |
| 24-month plan simulation (controlled clock) | E4 DoD |

## Coverage (CI fails below)
- `domain/` of each context and `@mf/shared-kernel`: **≥ 90%** of lines and branches.
- Whole project: **≥ 75%**.

## Commands
- `pnpm test`: unit tests across the monorepo (Turborepo)
- `pnpm --filter api test:int`: integration
- `pnpm --filter e2e test`: Playwright (starts api and web)
- `pnpm test -- --coverage`
