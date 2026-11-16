# e4a-plano-lotes proofs

**HEAD**: be96c71
**Tree**: clean
**Result**: 80 pass, 0 fail; mutations 5 killed, 0 not

| Check | Proof | Ran | Passed | Result |
| --- | --- | --- | --- | --- |
| C1 | `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/components/plan-form.test.tsx -t "PLN-01"` | 4 | 4 | pass |
| C2 | `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/components/plan-form.test.tsx -t "PLN-02"` | 1 | 1 | pass |
| C3 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-03"` | 2 | 2 | pass |
| C4 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-04"` | 3 | 3 | pass |
| C5 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-05"` | 3 | 3 | pass |
| C6 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-06"` | 1 | 1 | pass |
| C7 | `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/components/acknowledgement-term.test.tsx -t "P` | 1 | 1 | pass |
| C8 | `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/components/plan-form.test.tsx -t "PLN-08"` | 2 | 2 | pass |
| C9 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-09"` | 1 | 1 | pass |
| C10 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-10"` | 1 | 1 | pass |
| C11 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-11"` | 1 | 1 | pass |
| C12 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-12"` | 1 | 1 | pass |
| C13 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-13"` | 1 | 1 | pass |
| C14 | `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/pages/portfolio-page.test.tsx -t "PLN-14"` | 1 | 1 | pass |
| C15 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-15"` | 1 | 1 | pass |
| C16 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.fact` | 1 | 1 | pass |
| C17 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.fact` | 1 | 1 | pass |
| C18 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.fact` | 1 | 1 | pass |
| C19 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.fact` | 1 | 1 | pass |
| C20 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.fact` | 1 | 1 | pass |
| C21 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.fact` | 1 | 1 | pass |
| C22 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.fact` | 1 | 1 | pass |
| C23 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.fact` | 1 | 1 | pass |
| C24 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/value-objects/business-day-cal` | 5 | 5 | pass |
| C25 | `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/components/tranche-schedule-table.test.tsx -t ` | 1 | 1 | pass |
| C26 | `cd apps/api && pnpm exec vitest run --project int test/integration/b3-holidays.int-spec.ts -t "HOL-01"` | 3 | 3 | pass |
| C27 | `cd apps/api && pnpm exec vitest run --project int test/integration/b3-holidays.int-spec.ts -t "HOL-02"` | 2 | 2 | pass |
| C28 | `cd apps/api && pnpm exec vitest run --project int test/integration/b3-holidays.int-spec.ts -t "HOL-03"` | 2 | 2 | pass |
| C29 | `cd apps/api && pnpm exec vitest run --project int test/integration/b3-holidays.int-spec.ts -t "HOL-04"` | 1 | 1 | pass |
| C30 | `cd apps/api && pnpm exec vitest run --project int test/integration/b3-holidays.int-spec.ts -t "HOL-05"` | 1 | 1 | pass |
| C31 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/application/queries/get-portfolio-pla` | 2 | 2 | pass |
| C32 | `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/pages/portfolio-page.test.tsx -t "HOL-07"` | 2 | 2 | pass |
| C33 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/application/use-cases/generate-tranch` | 3 | 3 | pass |
| C34 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-selection.pol` | 4 | 4 | pass |
| C35 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/equal-weight-quantity` | 1 | 1 | pass |
| C36 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/equal-weight-quantity` | 2 | 2 | pass |
| C37 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/equal-weight-quantity` | 1 | 1 | pass |
| C38 | `cd apps/web && pnpm exec vitest run src/features/tranche/components/recommendation-table.test.tsx -t "REC-06"` | 2 | 2 | pass |
| C39 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/equal-weight-quantity` | 1 | 1 | pass |
| C40 | `cd apps/web && pnpm exec vitest run src/features/tranche/components/recommendation-table.test.tsx -t "REC-08"` | 1 | 1 | pass |
| C41 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-selection.pol` | 1 | 1 | pass |
| C42 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-tranches.int-spec.ts -t "REC-10"` | 1 | 1 | pass |
| C43 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-tranches.int-spec.ts -t "REC-11"` | 1 | 1 | pass |
| C44 | `cd apps/web && pnpm exec vitest run src/features/tranche/pages/tranche-page.test.tsx -t "REC-12"` | 2 | 2 | pass |
| C45 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate` | 4 | 4 | pass |
| C46 | `cd apps/web && pnpm exec vitest run src/features/tranche/components/recommendation-table.test.tsx -t "REC-14"` | 1 | 1 | pass |
| C47 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate` | 1 | 1 | pass |
| C48 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate` | 1 | 1 | pass |
| C49 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate` | 2 | 2 | pass |
| C50 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/application/use-cases/confirm-tranche` | 1 | 1 | pass |
| C51 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate` | 3 | 3 | pass |
| C52 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-purchases.int-spec.ts -t "BUY-05"` | 7 | 7 | pass |
| C53 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate` | 1 | 1 | pass |
| C54 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate` | 2 | 2 | pass |
| C55 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-purchases.int-spec.ts -t "BUY-08"` | 1 | 1 | pass |
| C56 | `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/components/active-positions-table.test.tsx -t ` | 2 | 2 | pass |
| C57 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/application/use-cases/confirm-purchas` | 2 | 2 | pass |
| C58 | `cd apps/web && pnpm exec vitest run src/features/tranche/pages/tranche-page.test.tsx -t "DEV-01"` | 1 | 1 | pass |
| C59 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate` | 3 | 3 | pass |
| C60 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate` | 2 | 2 | pass |
| C61 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate` | 3 | 3 | pass |
| C62 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-purchases.int-spec.ts -t "DEV-05"` | 1 | 1 | pass |
| C63 | `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/pages/portfolio-page.test.tsx -t "DEV-06"` | 2 | 2 | pass |
| C63 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate` | 1 | 1 | pass |
| C64 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/application/use-cases/mark-not-bought` | 2 | 2 | pass |
| C65 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-exports.int-spec.ts -t "EXP-01"` | 1 | 1 | pass |
| C66 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/infrastructure/exporters/csv-tranche-` | 4 | 4 | pass |
| C67 | `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/infrastructure/exporters/pdf-tranche-` | 5 | 5 | pass |
| C68 | `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-exports.int-spec.ts -t "EXP-04"` | 2 | 2 | pass |
| C69 | `cd apps/web && pnpm exec vitest run src/app/layouts/app-shell.test.tsx -t "WEB-01"` | 1 | 1 | pass |
| C70 | `cd apps/web && pnpm exec vitest run src/features/tranche/pages/tranche-page.test.tsx -t "WEB-02"` | 3 | 3 | pass |
| C71 | `cd apps/e2e && pnpm exec playwright test tests/portfolio.e2e.ts -g "WEB-03"` | 1 | - | pass |
| C72 | `cd apps/e2e && pnpm exec playwright test tests/portfolio.e2e.ts -g "WEB-04"` | 1 | - | pass |
| C73 | `cd apps/web && pnpm exec vitest run src/features/tranche/pages/tranche-page.test.tsx -t "WEB-05"` | 3 | 3 | pass |
| C74 | `cd apps/web && pnpm exec vitest run src/features/tranche/components/recommendation-table.test.tsx -t "WEB-06"` | 1 | 1 | pass |
| C75 | `cd apps/e2e && pnpm exec playwright test tests/portfolio.e2e.ts -g "WEB-07"` | 1 | - | pass |
| Build | `pnpm build` | - | - | pass |
| Build | `pnpm typecheck` | - | - | pass |
| Build | `pnpm lint` | - | - | pass |
| Build | `pnpm depcruise` | - | - | pass |

## Mutations

| Mutation | Location | Killed |
| --- | --- | --- |
| C17 tranche sizes smaller-first instead of larger-first | `apps/api/src/modules/portfolio/domain/services/tranche-schedule.factory.ts:33` | yes |
| C4 (L-1)*k bound tightened from 10 to 8 (refuses N=28, k=3) | `apps/api/src/modules/portfolio/domain/value-objects/plan-settings.vo.ts:72` | yes |
| C36 round-lot quantity rounds instead of floor | `apps/api/src/modules/portfolio/domain/services/equal-weight-quantity.sizer.ts:27` | yes |
| C33 ranking date max(today, tranche date) instead of min | `apps/api/src/modules/portfolio/application/use-cases/generate-tranche-recommendation/generate-tranche-recommendation.use-case.ts:38` | yes |
| C63 deviation count ignores off-list deviations | `apps/api/src/modules/portfolio/domain/model/portfolio-plan.aggregate.ts:454` | yes |
