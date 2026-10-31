# e1-ingestao-dados proofs

**HEAD**: e9c2ac2
**Tree**: clean
**Result**: 109 pass, 0 fail; mutations 5 killed, 0 not

| Check | Proof | Ran | Passed | Result |
| --- | --- | --- | --- | --- |
| C1 | `cd packages/shared-kernel && pnpm exec vitest run src/values/cnpj.spec.ts -t "FCA-05"` | 20 | 20 | pass |
| C2 | `cd apps/api && pnpm exec vitest run --project int test/integration/fixtures.int-spec.ts -t "END-01"` | 10 | 10 | pass |
| C3 | `cd apps/api && pnpm exec vitest run --project int test/integration/market-data-schema.int-spec.ts -t "END-06"` | 30 | 30 | pass |
| C4 | `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/files/zip-reader.spec.ts -t "UPL-` | 6 | 6 | pass |
| C5 | `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/files/zip-reader.spec.ts -t "UPL-` | 7 | 7 | pass |
| C6 | `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/files/latin1-line-reader.spec.ts ` | 4 | 4 | pass |
| C7 | `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/http/http-downloader.spec.ts -t "` | 4 | 4 | pass |
| C8 | `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/http/http-downloader.spec.ts -t "` | 1 | 1 | pass |
| C9 | `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/http/http-downloader.spec.ts -t "` | 5 | 5 | pass |
| C10 | `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/http/http-downloader.spec.ts -t "` | 8 | 8 | pass |
| C11 | `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/http/http-downloader.spec.ts -t "` | 6 | 6 | pass |
| C12 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/policies/statement-version.p` | 2 | 2 | pass |
| C13 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/policies/statement-version.p` | 4 | 4 | pass |
| C14 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/update-planners.spe` | 1 | 1 | pass |
| C15 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/update-planners.spe` | 2 | 2 | pass |
| C16 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/update-planners.spe` | 4 | 4 | pass |
| C17 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/update-planners.spe` | 2 | 2 | pass |
| C18 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-com` | 9 | 9 | pass |
| C19 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-com` | 2 | 2 | pass |
| C20 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/fca-tic` | 7 | 7 | pass |
| C21 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/fca-tic` | 2 | 2 | pass |
| C22 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/fca-tic` | 5 | 5 | pass |
| C23 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/fca-tic` | 7 | 7 | pass |
| C24 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-sta` | 9 | 9 | pass |
| C25 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-sta` | 5 | 5 | pass |
| C26 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-sta` | 1 | 1 | pass |
| C27 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-sta` | 4 | 4 | pass |
| C28 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-sta` | 3 | 3 | pass |
| C29 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-sta` | 2 | 2 | pass |
| C30 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-sta` | 2 | 2 | pass |
| C31 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-sta` | 2 | 2 | pass |
| C32 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-sta` | 3 | 3 | pass |
| C33 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-sta` | 5 | 5 | pass |
| C34 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-sta` | 1 | 1 | pass |
| C35 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/cotahist` | 1 | 1 | pass |
| C36 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/cotahist` | 4 | 4 | pass |
| C37 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/cotahist` | 3 | 3 | pass |
| C38 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/cotahist` | 2 | 2 | pass |
| C39 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/cotahist` | 5 | 5 | pass |
| C40 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/cotahist` | 21 | 21 | pass |
| C41 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/bcb/sgs-cdi` | 10 | 10 | pass |
| C42 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/ibovespa` | 3 | 3 | pass |
| C43 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/ibovespa` | 8 | 8 | pass |
| C44 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/ibovespa` | 3 | 3 | pass |
| C45 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/sector-c` | 5 | 5 | pass |
| C46 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/sector-c` | 3 | 3 | pass |
| C47 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/sector-c` | 3 | 3 | pass |
| C48 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/file-type.d` | 4 | 4 | pass |
| C49 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/file-type.d` | 13 | 13 | pass |
| C50 | `cd apps/api && pnpm exec vitest run --project int test/integration/market-records.int-spec.ts -t "COT-06"` | 1 | 1 | pass |
| C51 | `cd apps/api && pnpm exec vitest run --project int test/integration/market-records.int-spec.ts -t "BEN-07"` | 1 | 1 | pass |
| C52 | `cd apps/api && pnpm exec vitest run --project int test/integration/market-records.int-spec.ts -t "SET-04"` | 2 | 2 | pass |
| C53 | `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "REL-01"` | 3 | 3 | pass |
| C54 | `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "REL-02"` | 1 | 1 | pass |
| C55 | `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "REL-03"` | 1 | 1 | pass |
| C56 | `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "REL-08"` | 2 | 2 | pass |
| C57 | `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "REG-01"` | 2 | 2 | pass |
| C58 | `cd apps/api && pnpm exec vitest run --project int test/integration/source-file-provider.int-spec.ts -t "DL-04"` | 4 | 4 | pass |
| C59 | `cd apps/api && pnpm exec vitest run --project int test/integration/source-file-provider.int-spec.ts -t "DL-10"` | 3 | 3 | pass |
| C60 | `cd apps/api && pnpm exec vitest run --project int test/integration/source-file-provider.int-spec.ts -t "COT-09` | 5 | 5 | pass |
| C61 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/application/use-cases/process-impor` | 6 | 6 | pass |
| C62 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/application/use-cases/preview-uploa` | 4 | 4 | pass |
| C63 | `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-updates.int-spec.ts -t "DL-01"` | 3 | 3 | pass |
| C64 | `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-updates.int-spec.ts -t "DL-02"` | 3 | 3 | pass |
| C65 | `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-updates.int-spec.ts -t "DL-11"` | 1 | 1 | pass |
| C66 | `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-uploads.int-spec.ts -t "UPL-03"` | 6 | 6 | pass |
| C67 | `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-uploads.int-spec.ts -t "UPL-08"` | 1 | 1 | pass |
| C68 | `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-uploads.int-spec.ts -t "UPL-11"` | 1 | 1 | pass |
| C69 | `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-uploads.int-spec.ts -t "UPL-13"` | 2 | 2 | pass |
| C70 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/presentation/jobs/market-data-updat` | 5 | 5 | pass |
| C71 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/presentation/jobs/market-data-updat` | 5 | 5 | pass |
| C72 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/presentation/jobs/market-data-updat` | 2 | 2 | pass |
| C73 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/presentation/jobs/market-data-updat` | 4 | 4 | pass |
| C74 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/presentation/jobs/market-data-updat` | 5 | 5 | pass |
| C75 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/presentation/jobs/market-data-updat` | 2 | 2 | pass |
| C76 | `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-02"` | 2 | 2 | pass |
| C77 | `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-03"` | 1 | 1 | pass |
| C78 | `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-04"` | 1 | 1 | pass |
| C79 | `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-05"` | 1 | 1 | pass |
| C80 | `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-06"` | 1 | 1 | pass |
| C81 | `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-07"` | 1 | 1 | pass |
| C82 | `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-11"` | 1 | 1 | pass |
| C83 | `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-12"` | 2 | 2 | pass |
| C84 | `cd apps/web && pnpm exec vitest run src/features/data-import/components/update-data-button.test.tsx -t "REG-08` | 2 | 2 | pass |
| C85 | `cd apps/web && pnpm exec vitest run src/features/data-import/components/update-data-button.test.tsx -t "REG-09` | 1 | 1 | pass |
| C86 | `cd apps/web && pnpm exec vitest run src/features/data-import/components/import-instructions.test.tsx -t "UPL-0` | 7 | 7 | pass |
| C87 | `cd apps/web && pnpm exec vitest run src/features/data-import/components/upload-zone.test.tsx -t "UPL-02"` | 4 | 4 | pass |
| C88 | `cd apps/web && pnpm exec vitest run src/features/data-import/components/upload-zone.test.tsx -t "UPL-04"` | 2 | 2 | pass |
| C89 | `cd apps/web && pnpm exec vitest run src/features/data-import/components/upload-zone.test.tsx -t "UPL-05"` | 3 | 3 | pass |
| C90 | `cd apps/web && pnpm exec vitest run src/features/data-import/components/import-history-table.test.tsx -t "REG-` | 4 | 4 | pass |
| C91 | `cd apps/e2e && pnpm exec playwright test tests/data-import.e2e.ts -g "END-05"` | 1 | - | pass |
| C92 | `grep -q '| RF-ING-01 | E1 .*Implementado' docs/requisitos/07-rastreabilidade.md && grep -q '| RF-ING-10 | E1 .` | count unknown | - | pass |
| C93 | `! grep -q 'Usar só ÚLTIMO' docs/requisitos/02-fontes-de-dados.md` | count unknown | - | pass |
| C94 | `walk - real-import-proof.ts sem fonte em falha; WEGE3 = 46,16 e conta 3.05 = 3805395000, registrados em verifi` | - | - | pass (Walked) |
| C95 | `walk - ITR 2026 real em até 3 min e até 1,5 GB, medidos com /usr/bin/time -v e registrados em verification.md` | - | - | pass (Walked) |
| C96 | `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "STM-05"` | 2 | 2 | pass |
| C97 | `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/files/zip-reader.spec.ts -t "UPL-` | 9 | 9 | pass |
| C98 | `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/application/use-cases/launch-import` | 2 | 2 | pass |
| C99 | `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "FCA-06"` | 3 | 3 | pass |
| C100 | `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/http/http-downloader.spec.ts -t "` | 2 | 2 | pass |
| C101 | `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "SET-05"` | 1 | 1 | pass |
| C102 | `cd apps/api && pnpm exec vitest run --project int test/integration/source-file-provider.int-spec.ts -t "DL-14"` | 1 | 1 | pass |
| C103 | `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-uploads.int-spec.ts -t "UPL-14"` | 3 | 3 | pass |
| C104 | `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "BEN-03"` | 1 | 1 | pass |
| C105 | `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-updates.int-spec.ts -t "DL-02"` | 3 | 3 | pass |
| Build | `pnpm build` | - | - | pass |
| Build | `pnpm typecheck` | - | - | pass |
| Build | `pnpm lint` | - | - | pass |
| Build | `pnpm depcruise` | - | - | pass |

## Mutations

| Mutation | Location | Killed |
| --- | --- | --- |
| C5: real bytes no longer count toward the 2 GB total | `apps/api/src/shared/infrastructure/files/zip-reader.ts:167` | yes |
| C13: import pipeline ignores stored versions, old version stays is_current | `apps/api/src/modules/market-data/application/use-cases/import-file/import-pipeline.ts:136` | yes |
| C53: business write runs outside the transaction | `apps/api/src/modules/market-data/application/use-cases/import-file/import-file.use-case.ts:92` | yes |
| C12: received_at persisted as reference date (point-in-time) | `apps/api/src/modules/market-data/infrastructure/persistence/financial-statement.mapper.ts:35` | yes |
| C58: validators stored even when the import failed, later 304 hides the file | `apps/api/src/modules/market-data/application/use-cases/process-import-run/process-import-run.use-case.ts:163` | yes |
