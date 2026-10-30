# e0-fundacao proofs

**HEAD**: e57318b
**Tree**: clean
**Result**: 74 pass, 0 fail; mutations 3 killed, 0 not

| Check | Proof | Ran | Passed | Result |
| --- | --- | --- | --- | --- |
| C1 | `pnpm install --frozen-lockfile && node -e "const r=JSON.parse(require('child_process').execSync('pnpm ls -r --` | count unknown | - | pass |
| C2 | `walk - nvm exec 23 pnpm install termina com ERR_PNPM_UNSUPPORTED_ENGINE` | - | - | pass (Walked) |
| C3 | `! grep -nE '": "[~*<>^]' $(git ls-files '*package.json')` | count unknown | - | pass |
| C4 | `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "MONO-04"` | 1 | - | pass |
| C5 | `grep -q '"noUncheckedIndexedAccess": true' packages/tsconfig/base.json && grep -q '"exactOptionalPropertyTypes` | count unknown | - | pass |
| C6 | `cd packages/shared-kernel && pnpm exec vitest run src/result/result.spec.ts -t "KERN-01"` | 2 | 2 | pass |
| C7 | `cd packages/shared-kernel && pnpm exec vitest run src/domain/domain-error.spec.ts -t "KERN-02"` | 3 | 3 | pass |
| C8 | `cd packages/shared-kernel && pnpm exec vitest run src/domain/entity.spec.ts -t "KERN-03"` | 3 | 3 | pass |
| C9 | `cd packages/shared-kernel && pnpm exec vitest run src/domain/value-object.spec.ts -t "KERN-04"` | 7 | 7 | pass |
| C10 | `cd packages/shared-kernel && pnpm exec vitest run src/domain/aggregate-root.spec.ts -t "KERN-05"` | 3 | 3 | pass |
| C11 | `cd packages/shared-kernel && pnpm exec vitest run src/values/decimal.spec.ts -t "KERN-06"` | 3 | 3 | pass |
| C12 | `cd packages/shared-kernel && pnpm exec vitest run src/values/decimal.spec.ts -t "KERN-07"` | 15 | 15 | pass |
| C13 | `cd packages/shared-kernel && pnpm exec vitest run src/values/decimal.spec.ts -t "KERN-08"` | 15 | 15 | pass |
| C14 | `cd packages/shared-kernel && pnpm exec vitest run src/values/decimal.spec.ts -t "KERN-09"` | 4 | 4 | pass |
| C15 | `cd packages/shared-kernel && pnpm exec vitest run src/values/decimal.spec.ts -t "KERN-10"` | 6 | 6 | pass |
| C16 | `cd packages/shared-kernel && pnpm exec vitest run src/values/money.spec.ts -t "KERN-11"` | 5 | 5 | pass |
| C17 | `cd packages/shared-kernel && pnpm exec vitest run src/values/percentage.spec.ts -t "KERN-12"` | 4 | 4 | pass |
| C18 | `cd packages/shared-kernel && pnpm exec vitest run src/values/local-date.spec.ts -t "KERN-13"` | 4 | 4 | pass |
| C19 | `cd packages/shared-kernel && pnpm exec vitest run src/values/local-date.spec.ts -t "KERN-14"` | 24 | 24 | pass |
| C20 | `cd packages/shared-kernel && pnpm exec vitest run src/values/local-date.spec.ts -t "KERN-15"` | 6 | 6 | pass |
| C21 | `cd packages/shared-kernel && TZ=Pacific/Kiritimati pnpm exec vitest run src/values/local-date.spec.ts -t "KERN` | 1 | - | pass |
| C22 | `cd apps/api && pnpm exec vitest run test/fakes/fixed-clock.spec.ts -t "KERN-17"` | 4 | 4 | pass |
| C23 | `pnpm --filter @mf/shared-kernel test && grep -qE '"?lines"?: 90' packages/shared-kernel/vitest.config.ts && no` | 10 | - | pass |
| C24 | `cd apps/api && pnpm exec vitest run test/integration/health.int-spec.ts -t "API-01"` | 1 | 1 | pass |
| C25 | `cd apps/api && pnpm exec vitest run test/integration/health.int-spec.ts -t "API-02"` | 1 | 1 | pass |
| C26 | `cd apps/api && pnpm exec vitest run test/integration/problem-details.int-spec.ts -t "API-03"` | 1 | 1 | pass |
| C27 | `cd apps/api && pnpm exec vitest run test/integration/problem-details.int-spec.ts -t "API-04"` | 1 | 1 | pass |
| C28 | `cd apps/api && pnpm exec vitest run test/integration/problem-details.int-spec.ts -t "API-05"` | 2 | 2 | pass |
| C29 | `cd apps/api && pnpm exec vitest run src/shared/presentation/http/result-to-http.spec.ts -t "API-06"` | 5 | 5 | pass |
| C30 | `cd apps/api && pnpm exec vitest run test/integration/unit-of-work.int-spec.ts -t "API-07"` | 1 | 1 | pass |
| C31 | `cd apps/api && pnpm exec vitest run test/integration/unit-of-work.int-spec.ts -t "API-08"` | 2 | 2 | pass |
| C32 | `cd apps/api && pnpm exec vitest run src/shared/infrastructure/events/nest-domain-event-publisher.spec.ts -t "A` | 2 | 2 | pass |
| C33 | `cd apps/api && pnpm exec vitest run src/shared/infrastructure/clock/system-clock.spec.ts -t "API-10"` | 3 | 3 | pass |
| C34 | `cd apps/api && pnpm exec vitest run src/config/env.schema.spec.ts -t "API-11"` | 3 | 3 | pass |
| C35 | `cd apps/api && pnpm exec vitest run test/integration/bootstrap.int-spec.ts -t "API-12" && pnpm exec vitest run` | 4 | 4 | pass |
| C36 | `cd apps/api && pnpm exec vitest run test/integration/logging.int-spec.ts -t "API-13"` | 3 | 3 | pass |
| C37 | `cd apps/api && pnpm exec vitest run test/integration/openapi.int-spec.ts -t "API-14"` | 3 | 3 | pass |
| C38 | `cd apps/api && pnpm exec vitest run test/integration/serve-static.int-spec.ts -t "API-15"` | 6 | 6 | pass |
| C39 | `grep -q 'provider = "sqlite"' apps/api/prisma/schema/_base.prisma && grep -q 'generator' apps/api/prisma/schem` | count unknown | - | pass |
| C40 | `cd apps/api && pnpm exec vitest run test/integration/database.int-spec.ts -t "DB-02"` | 3 | 3 | pass |
| C41 | `cd apps/api && pnpm exec vitest run test/integration/database.int-spec.ts -t "DB-03"` | 1 | 1 | pass |
| C42 | `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "DB-04"` | 2 | 2 | pass |
| C43 | `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-01"` | 1 | - | pass |
| C44 | `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-02"` | 1 | - | pass |
| C45 | `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-03"` | 1 | - | pass |
| C46 | `cd apps/web && pnpm exec vitest run src/styles/theme.test.ts -t "WEB-04"` | 17 | 17 | pass |
| C47 | `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-05"` | 1 | - | pass |
| C48 | `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-06"` | 1 | - | pass |
| C49 | `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-07"` | 1 | - | pass |
| C50 | `cd apps/e2e && pnpm exec playwright test tests/app-shell.e2e.ts -g "WEB-08"` | 1 | - | pass |
| C51 | `pnpm depcruise` | count unknown | - | pass |
| C52 | `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "ARCH-02"` | 2 | 2 | pass |
| C53 | `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "ARCH-03"` | 8 | 8 | pass |
| C54 | `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "ARCH-04"` | 6 | 6 | pass |
| C55 | `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "ARCH-05"` | 5 | 5 | pass |
| C56 | `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "ARCH-06"` | 4 | 4 | pass |
| C57 | `cd apps/api && pnpm exec vitest run test/integration/dependency-rules.int-spec.ts -t "ARCH-07"` | 3 | 3 | pass |
| C58 | `pnpm lint` | count unknown | - | pass |
| C59 | `cd packages/eslint-config && pnpm exec vitest run src/index.spec.ts -t "QUAL-02"` | 4 | 4 | pass |
| C60 | `f=$(mktemp) && printf 'update stuff\n' > $f && ! pnpm exec commitlint --edit $f && printf 'feat(api): adiciona` | count unknown | - | pass |
| C61 | `walk - um commit com arquivo mal formatado sai formatado pelo lint-staged` | - | - | pass (Walked) |
| C62 | `pnpm verify` | 1 | - | pass |
| C63 | `f=.github/workflows/ci.yml; grep -q 'push' $f && grep -q 'pull_request' $f && grep -q 'frozen-lockfile' $f && ` | count unknown | - | pass |
| C64 | `bash docker/smoke-test.sh` | count unknown | - | pass |
| C65 | `grep -q '127.0.0.1:3000:3000' docker-compose.yml && grep -q './data:/app/data' docker-compose.yml && grep -qE ` | count unknown | - | pass |
| C66 | `git check-ignore -q docs/magic-formula.pdf && git check-ignore -q .env && git check-ignore -q .env.local && gi` | count unknown | - | pass |
| C67 | `cd apps/api && pnpm exec vitest run test/integration/database.int-spec.ts -t "creates the data directory"` | 2 | 2 | pass |
| C68 | `walk - PLAYWRIGHT_BROWSERS_PATH=/tmp/vazio pnpm --filter e2e test sai com código ≠ 0 e a dica de playwright in` | - | - | pass (Walked) |
| C69 | `cd apps/api && pnpm exec vitest run test/fakes/in-memory-domain-event-publisher.spec.ts -t "API-09"` | 2 | 2 | pass |
| C70 | `grep -q 'pnpm dev' README.md && grep -q 'docker compose up' README.md && grep -q 'Node.js 24' README.md && gre` | count unknown | - | pass |
| Build | `pnpm build` | - | - | pass |
| Build | `pnpm typecheck` | - | - | pass |
| Build | `pnpm lint` | - | - | pass |
| Build | `pnpm depcruise` | - | - | pass |

## Mutations

| Mutation | Location | Killed |
| --- | --- | --- |
| C21 plusDays reads the host-local day instead of the UTC day | `packages/shared-kernel/src/values/local-date.ts:49` | yes |
| C55 presentation may import another context's index.ts | `.dependency-cruiser.cjs:139` | yes |
| C35 API listens on every interface, ignoring HOST | `apps/api/src/bootstrap.ts:17` | yes |
