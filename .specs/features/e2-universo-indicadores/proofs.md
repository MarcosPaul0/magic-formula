# e2-universo-indicadores proofs

**HEAD**: d73b442
**Tree**: clean
**Result**: 105 pass, 1 fail; mutations 5 killed, 0 not

| Check | Proof | Ran | Passed | Result |
| --- | --- | --- | --- | --- |
| C1 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/current-statement.s` | 2 | 2 | pass |
| C2 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/current-statement.s` | 2 | 2 | pass |
| C3 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/current-statement.s` | 2 | 2 | pass |
| C4 | `cd apps/api && pnpm exec vitest run --project int test/integration/fundamentals-reader.int-spec.ts -t "PIT-04"` | 3 | 3 | pass |
| C5 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/application/queries/get-fundamental` | 4 | 4 | pass |
| C6 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/current-statement.s` | 2 | 2 | pass |
| C7 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/application/queries/get-universe/get-` | 1 | 1 | pass |
| C8 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/fca-tic` | 4 | 4 | pass |
| C9 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/policies/ticker-completion.p` | 8 | 8 | pass |
| C10 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/policies/ticker-completion.p` | 1 | 1 | pass |
| C11 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/policies/ticker-completion.p` | 1 | 1 | pass |
| C12 | `cd apps/api && pnpm exec vitest run --project int test/integration/fundamentals-reader.int-spec.ts -t "TKR-05"` | 1 | 1 | pass |
| C13 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/trailing-twelve-mon` | 15 | 15 | pass |
| C14 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/trailing-twelve-mon` | 7 | 7 | pass |
| C15 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/trailing-twelve-mon` | 1 | 1 | pass |
| C16 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/trailing-twelve-mon` | 4 | 4 | pass |
| C17 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/trailing-twelve-mon` | 1 | 1 | pass |
| C18 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/return-on-capital.cal` | 3 | 3 | pass |
| C19 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/return-on-capital.cal` | 2 | 2 | pass |
| C20 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/return-on-capital.cal` | 4 | 4 | pass |
| C21 | `cd apps/api && pnpm exec vitest run src/modules/screening/domain/services/market-cap.calculator.spec.ts test/i` | 10 | 10 | pass |
| C22 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/market-cap.calculator` | 4 | 4 | pass |
| C23 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/share-scale.policy.sp` | 4 | 4 | pass |
| C24 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/share-scale.policy.sp` | 4 | 4 | pass |
| C25 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/earnings-yield.calcul` | 4 | 4 | pass |
| C26 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-sta` | 5 | 5 | pass |
| C27 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/earnings-yield.calcul` | 2 | 2 | pass |
| C28 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/earnings-yield.calcul` | 1 | 1 | pass |
| C29 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/market-cap.calculator` | 1 | 1 | pass |
| C30 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/unive` | 20 | 20 | pass |
| C31 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/unive` | 1 | 1 | pass |
| C32 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/regis` | 2 | 2 | pass |
| C33 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/regis` | 7 | 7 | pass |
| C34 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/regis` | 3 | 3 | pass |
| C35 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/sector-exclusion.poli` | 3 | 3 | pass |
| C36 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/sector-exclusion.poli` | 2 | 2 | pass |
| C37 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/sector-exclusion.poli` | 15 | 15 | pass |
| C38 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/regis` | 3 | 3 | pass |
| C39 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/finan` | 2 | 2 | pass |
| C40 | `cd apps/api && pnpm exec vitest run src/modules/screening/domain/services/liquidity.calculator.spec.ts test/in` | 10 | 10 | pass |
| C41 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/finan` | 3 | 3 | pass |
| C42 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/finan` | 2 | 2 | pass |
| C43 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/finan` | 10 | 10 | pass |
| C44 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/finan` | 3 | 3 | pass |
| C45 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/finan` | 3 | 3 | pass |
| C46 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/liquidity.calculator.` | 2 | 2 | pass |
| C47 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-candidate.fa` | 2 | 2 | pass |
| C48 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-candidate.fa` | 2 | 2 | pass |
| C49 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/sector-exclusion.poli` | 2 | 2 | pass |
| C50 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/unive` | 13 | 13 | pass |
| C51 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/value-objects/screening-parame` | 37 | 37 | pass |
| C52 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/value-objects/screening-parame` | 1 | 1 | pass |
| C53 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/value-objects/screening-parame` | 21 | 21 | pass |
| C54 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/application/use-cases/save-screening-` | 1 | 1 | pass |
| C55 | `cd apps/web && pnpm exec vitest run src/features/settings/components/screening-parameters-form.test.tsx -t "CF` | 3 | 3 | pass |
| C56 | `cd apps/web && pnpm exec vitest run src/features/settings/components/screening-parameters-form.test.tsx -t "CF` | 2 | 2 | pass |
| C57 | `cd apps/web && pnpm exec vitest run src/features/settings/components/screening-parameters-form.test.tsx -t "CF` | 2 | 2 | pass |
| C58 | `cd apps/web && pnpm exec vitest run src/features/settings/components/screening-parameters-form.test.tsx -t "CF` | 4 | 4 | pass |
| C59 | `cd apps/web && pnpm exec vitest run src/features/settings/components/screening-parameters-form.test.tsx -t "CF` | 1 | 1 | pass |
| C60 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/value-objects/screening-parame` | 12 | 12 | pass |
| C61 | `cd apps/web && pnpm exec vitest run src/features/ranking/pages/universe-page.test.tsx -t "WEB-01"` | 1 | 1 | pass |
| C62 | `cd apps/web && pnpm exec vitest run src/features/ranking/components/eligible-companies-table.test.tsx -t "WEB-` | 6 | 6 | pass |
| C63 | `cd apps/web && pnpm exec vitest run src/features/ranking/pages/universe-page.test.tsx -t "WEB-03"` | 2 | 2 | pass |
| C64 | `cd apps/web && pnpm exec vitest run src/features/ranking/components/excluded-companies-table.test.tsx -t "WEB-` | 7 | 7 | pass |
| C65 | `cd apps/web && pnpm exec vitest run src/features/ranking/components/eligible-companies-table.test.tsx -t "WEB-` | 2 | 2 | pass |
| C66 | `cd apps/web && pnpm exec vitest run src/features/ranking/pages/universe-page.test.tsx -t "WEB-06"` | 1 | 1 | pass |
| C67 | `cd apps/web && pnpm exec vitest run src/features/ranking/pages/universe-page.test.tsx -t "WEB-07"` | 1 | 1 | pass |
| C68 | `cd apps/web && pnpm exec vitest run src/features/ranking/pages/universe-page.test.tsx -t "WEB-08"` | 1 | 1 | pass |
| C69 | `cd apps/web && pnpm exec vitest run src/features/ranking/components/excluded-companies-table.test.tsx -t "WEB-` | 1 | 1 | pass |
| C70 | `cd apps/web && pnpm exec vitest run src/app/layouts/app-shell.test.tsx -t "WEB-10"` | 2 | 2 | pass |
| C71 | `cd apps/web && pnpm exec vitest run src/features/settings/components/screening-parameters-form.test.tsx -t "WE` | 7 | 7 | pass |
| C72 | `cd apps/e2e && pnpm exec playwright test tests/universe.e2e.ts -g "WEB-12"` | 1 | - | pass |
| C73 | `cd apps/web && pnpm exec vitest run src/app/layouts/app-shell.test.tsx -t "WEB-13"` | 2 | 2 | pass |
| C74 | `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "API-01"` | 1 | 1 | pass |
| C75 | `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "API-02"` | 1 | 1 | pass |
| C76 | `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "API-03"` | 2 | 2 | pass |
| C77 | `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "API-04"` | 3 | 3 | pass |
| C78 | `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "API-05"` | 2 | 2 | pass |
| C79 | `cd apps/api && pnpm exec vitest run --project int test/integration/screening-parameters-http.int-spec.ts -t "A` | 1 | 1 | pass |
| C80 | `cd apps/api && pnpm exec vitest run --project int test/integration/screening-parameters-http.int-spec.ts -t "A` | 3 | 3 | pass |
| C81 | `cd apps/api && pnpm exec vitest run --project int test/integration/screening-parameters-http.int-spec.ts -t "A` | 2 | 2 | pass |
| C82 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/infrastructure/adapters/market-data-f` | 7 | 7 | pass |
| C83 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/application/queries/get-universe/get-` | 2 | 2 | pass |
| C84 | `walk - real-universe-proof.ts sobre cópia de data/app.db, números registrados em real-proof.md` | - | - | pass (Walked) |
| C85 | `walk - real-universe-proof.ts sobre cópia de data/app.db, números registrados em real-proof.md` | - | - | pass (Walked) |
| C86 | `walk - real-universe-proof.ts sobre cópia de data/app.db, números registrados em real-proof.md` | - | - | pass (Walked) |
| C87 | `f=.specs/features/e2-universo-indicadores/conferencia-10-empresas.md; test $(grep -c '^| EBIT LTM ' $f) -ge 10` | count unknown | - | pass |
| C88 | `python3 -I .specs/features/e2-universo-indicadores/conferencia/calcula-diferencas.py` | count unknown | - | **fail** |
| C89 | `walk - relatório conferencia-10-empresas.md gerado pelo script e preenchido pelo usuário` | - | - | pass (Walked) |
| C90 | `python3 -I .specs/features/e2-universo-indicadores/conferencia/confere-documentos.py doc-01` | count unknown | - | pass |
| C91 | `python3 -I .specs/features/e2-universo-indicadores/conferencia/confere-documentos.py doc-02` | count unknown | - | pass |
| C92 | `sh -c "cd apps/api && pnpm exec vitest run --project unit --coverage"` | 63 | - | pass |
| C93 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-com` | 8 | 8 | pass |
| C94 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/regis` | 4 | 4 | pass |
| C95 | `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "UNI-24"` | 1 | 1 | pass |
| C96 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/fca-tic` | 2 | 2 | pass |
| C97 | `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/share-count-jump.poli` | 7 | 7 | pass |
| C98 | `cd apps/web && pnpm exec vitest run src/features/ranking/components/eligible-companies-table.test.tsx -t "WEB-` | 1 | 1 | pass |
| C99 | `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "UNI-25"` | 1 | 1 | pass |
| C100 | `cd apps/api && pnpm exec vitest run src/modules/market-data/domain/services/current-statement.selector.spec.ts` | 4 | 4 | pass |
| C101 | `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "API-11"` | 1 | 1 | pass |
| C102 | `cd apps/api && pnpm exec vitest run --project int test/integration/dependency-rules.int-spec.ts -t "ARCH-0[58]` | 7 | 7 | pass |
| Build | `pnpm build` | - | - | pass |
| Build | `pnpm typecheck` | - | - | pass |
| Build | `pnpm lint` | - | - | pass |
| Build | `pnpm depcruise` | - | - | pass |

## Mutations

| Mutation | Location | Killed |
| --- | --- | --- |
| PIT-02/IND-04: DFP and prior ITR of ebitTtm stop filtering receivedAt <= asOf | `apps/api/src/modules/market-data/domain/services/trailing-twelve-months.calculator.ts:38` | yes |
| IND-18: previous share count read from statements delivered after asOf | `apps/api/src/modules/market-data/domain/services/current-statement.selector.ts:49` | yes |
| UNI-11: sessions without a trade stop counting as zero in the liquidity average | `apps/api/src/modules/market-data/infrastructure/persistence/prisma-fundamentals.reader.ts:104` | yes |
| IND-09: preferred treasury shares stop being subtracted from market cap | `apps/api/src/modules/market-data/infrastructure/persistence/prisma-fundamentals.reader.ts:64` | yes |
| PIT-05 edge: lookback loses the session at exactly maxSessionsWithoutTrade | `apps/api/src/modules/screening/application/queries/get-universe/get-universe.handler.ts:109` | yes |
