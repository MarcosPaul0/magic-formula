# E3 — Ranking da Fórmula Mágica Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/e3-ranking/design.md`
**Status**: Approved
**Approved**: 2026-11-04 - user: "yes"
**Mutations**: 5
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm depcruise`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `AGENTS.md`, `.claude/rules/testing.md`, `.claude/rules/patterns.md`, `apps/api/vitest.config.ts`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| Domínio de `market-data` e `screening` | unit | ≥ 90% de linhas e branches; 1:1 com os critérios; sem mocks; builders | `apps/api/src/modules/*/domain/**/*.spec.ts` | `pnpm --filter api test` |
| Aplicação, ACL e exportadores | unit | Fakes na aplicação (`apps/api/test/fakes`); feliz, borda e erro | `apps/api/src/modules/*/{application,infrastructure}/**/*.spec.ts` | `pnpm --filter api test` |
| `@mf/contracts` | unit | Aceita o válido e rejeita o inválido | `packages/contracts/src/**/*.spec.ts` | `pnpm --filter @mf/contracts test` |
| Persistência e HTTP | integration | Cada rota: feliz, borda e erro; SQLite temporário | `apps/api/test/integration/*.int-spec.ts` | `pnpm --filter api test:int` |
| Web | unit | Cada estado e cada controle; MSW | `apps/web/src/**/*.test.ts(x)` | `pnpm --filter web test` |
| Fluxo do ranking | e2e | Caminho do DoD | `apps/e2e/tests/*.e2e.ts` | `pnpm --filter e2e test` |
| Documentação e prova real | none | Gate de build | - | build gate only |

## Gate Check Commands

> Generated from codebase - confirm before Execute.

| Gate Level | When to Use | Command |
| --- | --- | --- |
| Quick | Tarefas só com testes unitários | `pnpm test` |
| Full | Tarefas com integração ou e2e | `pnpm test && pnpm --filter api test:int` (e `pnpm --filter e2e test` na tarefa e2e) |
| Build | Fim de fase e tarefas sem teste | `pnpm verify` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Proveniência em `market-data`

```
T1 → T2 → T3 → T4 → T5
```

### Phase 2: Domínio do ranking

```
T6 → T7 → T8 → T9 → T10 → T11
```

### Phase 3: Aplicação

```
T12 → T13 → T14 → T15 → T16 → T17 → T18
```

### Phase 4: Persistência e exportadores

```
T19 → T20 → T21 → T22 → T23 → T24
```

### Phase 5: Contratos e HTTP

```
T25 → T26 → T27 → T28 → T29
```

### Phase 6: Web: tela de ranking

```
T30 → T31 → T32 → T33 → T34 → T35 → T36 → T37
```

### Phase 7: Web: detalhe, comparação e e2e

```
T38 → T39 → T40 → T41
```

### Phase 8: Documentos

```
T42 → T43 → T44
```

---

## Task Breakdown

### T1: Fontes das contas na ACL da CVM

**What**: `StatementFigureLine.sources` (código, descrição e valor de cada conta) preenchido por `translateStatementFigures`; arrendamento leva uma fonte por subconta.
**Where**: `apps/api/src/modules/market-data/infrastructure/gateways/cvm/cvm-statement-figures.translator.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DET-01

**Done when**:

- [x] DET-01 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): guarda código e descrição das contas usadas (RF-IND-05)`

---

### T2: Termos do EBIT LTM

**What**: `TrailingTwelveMonthsCalculator.calculateWithTerms` devolve o valor e os termos (YTD, anual, YTD anterior) com o documento e as fontes de cada um; `calculate` delega.
**Where**: `apps/api/src/modules/market-data/domain/services/trailing-twelve-months.calculator.ts`
**Depends on**: T1
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DET-03

**Done when**:

- [x] DET-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): expõe os termos do EBIT LTM (RF-IND-05)`

---

### T3: Data do último negócio

**What**: `TickerActivity.lastTradeDate` lido pelo `PrismaFundamentalsReader`.
**Where**: `apps/api/src/modules/market-data/infrastructure/persistence/prisma-fundamentals.reader.ts`
**Depends on**: T2
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DET-02

**Done when**:

- [x] DET-02 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): lê a data do último negócio de cada ticker (RF-IND-05)`

---

### T4: Proveniência no read model da facade

**What**: `CompanyStatementReadModel.ebitTerms`, `figureSources` e `CompanyTickerReadModel.lastTradeDate` montados no handler.
**Where**: `apps/api/src/modules/market-data/application/queries/get-fundamentals-as-of/get-fundamentals-as-of.handler.ts`
**Depends on**: T3
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DET-01, DET-02, DET-03

**Done when**:

- [x] DET-01 coberto por teste nomeado com o ID
- [x] DET-02 coberto por teste nomeado com o ID
- [x] DET-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): devolve a proveniência dos fundamentos na facade (RF-IND-05)`

---

### T5: Proveniência no ACL do screening

**What**: `MarketDataFundamentalsAdapter` traduz os campos novos para `CompanyFacts` (documentos, fontes, termos, data do pregão).
**Where**: `apps/api/src/modules/screening/infrastructure/adapters/market-data-fundamentals.adapter.ts`
**Depends on**: T4
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DET-01, DET-02, DET-03

**Done when**:

- [x] DET-01 coberto por teste nomeado com o ID
- [x] DET-02 coberto por teste nomeado com o ID
- [x] DET-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): traduz a proveniência dos fundamentos (RF-IND-05)`

---

### T6: Ranker da Fórmula Mágica

**What**: `MagicFormulaRanker.rank` com posições "min", pontuação, desempates, decil, `ebit_negativo` e Top 30, incluindo os Casos 1 e 2 de 03 §3.
**Where**: `apps/api/src/modules/screening/domain/services/magic-formula.ranker.ts`
**Depends on**: None
**Reuses**: `Decimal` de `@mf/shared-kernel`; 03 §3
**Requirement**: RNK-01, RNK-02, RNK-03, RNK-04, RNK-05, RNK-06, RNK-07, RNK-08, RNK-09, RNK-10, RNK-11, RNK-12

**Done when**:

- [x] RNK-01 coberto por teste nomeado com o ID
- [x] RNK-02 coberto por teste nomeado com o ID
- [x] RNK-03 coberto por teste nomeado com o ID
- [x] RNK-04 coberto por teste nomeado com o ID
- [x] RNK-05 coberto por teste nomeado com o ID
- [x] RNK-06 coberto por teste nomeado com o ID
- [x] RNK-07 coberto por teste nomeado com o ID
- [x] RNK-08 coberto por teste nomeado com o ID
- [x] RNK-09 coberto por teste nomeado com o ID
- [x] RNK-10 coberto por teste nomeado com o ID
- [x] RNK-11 coberto por teste nomeado com o ID
- [x] RNK-12 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): calcula o ranking da Fórmula Mágica (RF-RNK-01)`

---

### T7: Proveniência no candidato do universo

**What**: `UniverseCandidateFactory` leva documento, fontes, termos do LTM e preços/quantidades usados no VM até `EligibleCompany`.
**Where**: `apps/api/src/modules/screening/domain/services/universe-candidate.factory.ts`
**Depends on**: T6
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DET-01, DET-02, DET-03

**Done when**:

- [x] DET-01 coberto por teste nomeado com o ID
- [x] DET-02 coberto por teste nomeado com o ID
- [x] DET-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): leva a proveniência até a elegível (RF-IND-05)`

---

### T8: Memória de cálculo

**What**: `CalculationMemoryFactory.build` + VO `CalculationMemory` com contas, preços, passos da fórmula e posições.
**Where**: `apps/api/src/modules/screening/domain/services/calculation-memory.factory.ts`
**Depends on**: T7
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DET-01, DET-02, DET-03, DET-04

**Done when**:

- [x] DET-01 coberto por teste nomeado com o ID
- [x] DET-02 coberto por teste nomeado com o ID
- [x] DET-03 coberto por teste nomeado com o ID
- [x] DET-04 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): monta a memória de cálculo (RF-IND-05)`

---

### T9: Agregado RankingSnapshot

**What**: `RankingSnapshot.create/restore`, `RankedCompany`, `AlgorithmVersion` (`1.0.0`), evento `RankingCalculated`, erro de invariante e interface do repositório.
**Where**: `apps/api/src/modules/screening/domain/model/ranking-snapshot.aggregate.ts`
**Depends on**: T8
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SNP-01, SNP-02, SNP-03, SNP-07

**Done when**:

- [x] SNP-01 coberto por teste nomeado com o ID
- [x] SNP-02 coberto por teste nomeado com o ID
- [x] SNP-03 coberto por teste nomeado com o ID
- [x] SNP-07 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): cria o snapshot imutável do ranking (RF-RNK-03)`

---

### T10: Serialização canônica

**What**: `RankingContentSerializer.serialize(snapshot)` com chaves ordenadas, decimais em `toString()` e sem `id`/`createdAt`.
**Where**: `apps/api/src/modules/screening/domain/services/ranking-content.serializer.ts`
**Depends on**: T9
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SNP-04

**Done when**:

- [x] SNP-04 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): serializa o conteúdo do snapshot para o hash (RNF-PRE-02)`

---

### T11: Comparador de snapshots

**What**: `RankingSnapshotComparator.compare(from, to)`: entradas e saídas do Top 30, variações ordenadas e empresas de um só lado.
**Where**: `apps/api/src/modules/screening/domain/services/ranking-snapshot.comparator.ts`
**Depends on**: T10
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: CMP-01, CMP-02, CMP-03, CMP-04

**Done when**:

- [x] CMP-01 coberto por teste nomeado com o ID
- [x] CMP-02 coberto por teste nomeado com o ID
- [x] CMP-03 coberto por teste nomeado com o ID
- [x] CMP-04 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): compara dois snapshots (RF-RNK-03)`

---

### T12: Serviço do universo

**What**: Extrai `UniverseListingService.listingAsOf` de `GetUniverseHandler`; o spec da E2 continua verde.
**Where**: `apps/api/src/modules/screening/application/services/universe-listing.service.ts`
**Depends on**: None
**Reuses**: `get-universe.handler.ts:92`
**Requirement**: SNP-14

**Done when**:

- [x] SNP-14 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `refactor(screening): extrai o cálculo do universo para um serviço`

---

### T13: Caso de uso Calcular ranking

**What**: `CalculateRankingUseCase` com portas `ContentHasher`, `IdGenerator`, `RankingSnapshotRepository`, fakes em `apps/api/test/fakes` e `rankingCalculated` no logger.
**Where**: `apps/api/src/modules/screening/application/use-cases/calculate-ranking/calculate-ranking.use-case.ts`
**Depends on**: T12
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SNP-01, SNP-02, SNP-04, SNP-05, SNP-06, SNP-08, SNP-09, SNP-10, SNP-11, SNP-15

**Done when**:

- [x] SNP-01 coberto por teste nomeado com o ID
- [x] SNP-02 coberto por teste nomeado com o ID
- [x] SNP-04 coberto por teste nomeado com o ID
- [x] SNP-05 coberto por teste nomeado com o ID
- [x] SNP-06 coberto por teste nomeado com o ID
- [x] SNP-08 coberto por teste nomeado com o ID
- [x] SNP-09 coberto por teste nomeado com o ID
- [x] SNP-10 coberto por teste nomeado com o ID
- [x] SNP-11 coberto por teste nomeado com o ID
- [x] SNP-15 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): calcula e guarda o snapshot do ranking (RF-RNK-03)`

---

### T14: Queries de snapshot

**What**: `ListRankingSnapshotsHandler` e `GetRankingSnapshotHandler` (id ou mais recente) sobre a porta `RankingSnapshotReader` e seu fake.
**Where**: `apps/api/src/modules/screening/application/queries/get-ranking-snapshot/get-ranking-snapshot.handler.ts`
**Depends on**: T13
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SNP-12, SNP-13, WEB-01

**Done when**:

- [x] SNP-12 coberto por teste nomeado com o ID
- [x] SNP-13 coberto por teste nomeado com o ID
- [x] WEB-01 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): lê snapshots de ranking (RF-RNK-03)`

---

### T15: Query da memória de uma empresa

**What**: `GetCompanyCalculationHandler` (snapshot informado ou mais recente; 404 de empresa fora).
**Where**: `apps/api/src/modules/screening/application/queries/get-company-calculation/get-company-calculation.handler.ts`
**Depends on**: T14
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DET-05, DET-06, DET-08

**Done when**:

- [x] DET-05 coberto por teste nomeado com o ID
- [x] DET-06 coberto por teste nomeado com o ID
- [x] DET-08 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): lê a memória de cálculo de uma empresa (RF-IND-05)`

---

### T16: Query do histórico de posição

**What**: `GetPositionHistoryHandler` com "Fora do ranking" para snapshots sem a empresa.
**Where**: `apps/api/src/modules/screening/application/queries/get-position-history/get-position-history.handler.ts`
**Depends on**: T15
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: HIS-01, HIS-02, HIS-03

**Done when**:

- [x] HIS-01 coberto por teste nomeado com o ID
- [x] HIS-02 coberto por teste nomeado com o ID
- [x] HIS-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): lê o histórico de posição de uma empresa (RF-RNK-04)`

---

### T17: Query da comparação

**What**: `CompareRankingSnapshotsHandler` lê os dois snapshots e chama o comparador; 404 se faltar um.
**Where**: `apps/api/src/modules/screening/application/queries/compare-ranking-snapshots/compare-ranking-snapshots.handler.ts`
**Depends on**: T16
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: CMP-06, CMP-07

**Done when**:

- [x] CMP-06 coberto por teste nomeado com o ID
- [x] CMP-07 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): compara snapshots na aplicação (RF-RNK-03)`

---

### T18: Query da exportação

**What**: `ExportRankingHandler` com a porta `RankingExporter` (formato → arquivo) e linhas na ordem da posição final.
**Where**: `apps/api/src/modules/screening/application/queries/export-ranking/export-ranking.handler.ts`
**Depends on**: T17
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: EXP-07

**Done when**:

- [x] EXP-07 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): prepara a exportação do ranking (RF-EXP-01)`

---

### T19: Tabelas e repositório do snapshot

**What**: Modelos em `screening.prisma`, migração `ranking_snapshots`, mapper e `PrismaRankingSnapshotRepository` (insere em transação; relê em violação de `@@unique`).
**Where**: `apps/api/src/modules/screening/infrastructure/persistence/prisma-ranking-snapshot.repository.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SNP-05, SNP-07

**Done when**:

- [x] SNP-05 coberto por teste nomeado com o ID
- [x] SNP-07 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(screening): grava snapshots de ranking (RF-RNK-03)`

---

### T20: Reader de snapshots

**What**: `PrismaRankingSnapshotReader`: lista, por id, mais recente, empresa, histórico.
**Where**: `apps/api/src/modules/screening/infrastructure/persistence/prisma-ranking-snapshot.reader.ts`
**Depends on**: T19
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SNP-12, HIS-03

**Done when**:

- [x] SNP-12 coberto por teste nomeado com o ID
- [x] HIS-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(screening): lê snapshots do banco (RF-RNK-03)`

---

### T21: Adapters de hash e id

**What**: `Sha256ContentHasher` (`node:crypto`) e `UuidIdGenerator`.
**Where**: `apps/api/src/modules/screening/infrastructure/adapters/sha256-content-hasher.adapter.ts`
**Depends on**: T20
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SNP-04

**Done when**:

- [x] SNP-04 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): calcula o hash SHA-256 do snapshot (RNF-PRE-02)`

---

### T22: Aviso legal em contracts

**What**: `LEGAL_DISCLAIMER` em `@mf/contracts`, usado pelo `DisclaimerBanner`.
**Where**: `packages/contracts/src/common/legal-disclaimer.ts`
**Depends on**: T21
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: EXP-06

**Done when**:

- [x] EXP-06 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `refactor(contracts): compartilha o texto do aviso legal (RNF-LEG-01)`

---

### T23: Exportador CSV

**What**: `CsvRankingExporter`: BOM, `;`, vírgula decimal, `DD/MM/AAAA`, aviso na 1ª linha, colunas e memória resumida.
**Where**: `apps/api/src/modules/screening/infrastructure/exporters/csv-ranking.exporter.ts`
**Depends on**: T22
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: EXP-03, EXP-04, EXP-06, EXP-07

**Done when**:

- [x] EXP-03 coberto por teste nomeado com o ID
- [x] EXP-04 coberto por teste nomeado com o ID
- [x] EXP-06 coberto por teste nomeado com o ID
- [x] EXP-07 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): exporta o ranking em CSV (RF-EXP-01)`

---

### T24: Exportador XLSX

**What**: `XlsxRankingExporter` com abas "Ranking" e "Parâmetros" e aviso nas duas.
**Where**: `apps/api/src/modules/screening/infrastructure/exporters/xlsx-ranking.exporter.ts`
**Depends on**: T23
**Reuses**: `exceljs` já instalado
**Requirement**: EXP-05, EXP-06

**Done when**:

- [x] EXP-05 coberto por teste nomeado com o ID
- [x] EXP-06 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): exporta o ranking em XLSX (RF-EXP-01)`

---

### T25: DTOs do ranking

**What**: `ranking-snapshot.dto.ts`, `company-calculation.dto.ts`, `ranking-comparison.dto.ts` e `position-history.dto.ts` em `@mf/contracts`.
**Where**: `packages/contracts/src/screening/ranking-snapshot.dto.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SNP-02

**Done when**:

- [x] SNP-02 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(contracts): define os contratos do ranking (RF-RNK-02)`

---

### T26: Rotas de cálculo e leitura

**What**: `RankingSnapshotsController` com `POST`, lista, `latest` e `:id`, presenter e wiring no `screening.module.ts`.
**Where**: `apps/api/src/modules/screening/presentation/http/ranking-snapshots.controller.ts`
**Depends on**: T25
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SNP-05, SNP-06, SNP-07, SNP-08, SNP-09, SNP-12, SNP-13, SNP-14

**Done when**:

- [x] SNP-05 coberto por teste nomeado com o ID
- [x] SNP-06 coberto por teste nomeado com o ID
- [x] SNP-07 coberto por teste nomeado com o ID
- [x] SNP-08 coberto por teste nomeado com o ID
- [x] SNP-09 coberto por teste nomeado com o ID
- [x] SNP-12 coberto por teste nomeado com o ID
- [x] SNP-13 coberto por teste nomeado com o ID
- [x] SNP-14 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(screening): expõe o cálculo e a leitura de snapshots (RF-RNK-03)`

---

### T27: Rotas de empresa e histórico

**What**: `GET :id/companies/:ticker` e `GET /ranked-companies/:ticker/history` no controller, com presenter.
**Where**: `apps/api/src/modules/screening/presentation/http/ranked-companies.controller.ts`
**Depends on**: T26
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DET-05, DET-08, HIS-01

**Done when**:

- [x] DET-05 coberto por teste nomeado com o ID
- [x] DET-08 coberto por teste nomeado com o ID
- [x] HIS-01 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(screening): expõe a memória e o histórico de uma empresa (RF-IND-05)`

---

### T28: Rotas de comparação e exportação

**What**: `GET compare?from=&to=` e `GET :id/export?format=` com `Content-Disposition`.
**Where**: `apps/api/src/modules/screening/presentation/http/ranking-snapshots.controller.ts`
**Depends on**: T27
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: CMP-06, CMP-07, EXP-01, EXP-02, EXP-08

**Done when**:

- [x] CMP-06 coberto por teste nomeado com o ID
- [x] CMP-07 coberto por teste nomeado com o ID
- [x] EXP-01 coberto por teste nomeado com o ID
- [x] EXP-02 coberto por teste nomeado com o ID
- [x] EXP-08 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(screening): expõe a comparação e a exportação do ranking (RF-EXP-01)`

---

### T29: Prova real do ranking

**What**: `scripts/real-ranking-proof.ts` + script `proof:ranking`: cópia de `data/app.db`, `POST` duas vezes, falha se > 5 s ou se o hash mudar; grava `real-proof.md`.
**Where**: `apps/api/scripts/real-ranking-proof.ts`
**Depends on**: T28
**Reuses**: `apps/api/scripts/real-universe-proof.ts`
**Requirement**: PER-01

**Done when**:

- [x] PER-01 conferido pela prova da Checks
- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `test(screening): mede o ranking com dados reais (RNF-DES-01)`

---

### T30: TanStack Table e BookReference

**What**: Instala `@tanstack/react-table` e `popover` do shadcn; cria `BookReference` ("Livro, p. N").
**Where**: `apps/web/src/components/common/book-reference.tsx`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: EDU-02

**Done when**:

- [x] EDU-02 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): cria a referência ao livro (RF-EDU-01)`

---

### T31: Modelo da tabela

**What**: `lib/ranking-table-model.ts`: busca sem acento, comparadores por coluna, paginação de 50.
**Where**: `apps/web/src/features/ranking/lib/ranking-table-model.ts`
**Depends on**: T30
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-07, WEB-08, WEB-09

**Done when**:

- [x] WEB-07 coberto por teste nomeado com o ID
- [x] WEB-08 coberto por teste nomeado com o ID
- [x] WEB-09 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): define busca, ordenação e paginação do ranking (RF-RNK-02)`

---

### T32: Hooks da API do ranking

**What**: `api/query-keys.ts`, `api/queries.ts` e `api/mutations.ts` do ranking.
**Where**: `apps/web/src/features/ranking/api/queries.ts`
**Depends on**: T31
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-01, WEB-12

**Done when**:

- [x] WEB-01 coberto por teste nomeado com o ID
- [x] WEB-12 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): consulta e calcula snapshots de ranking (RF-RNK-03)`

---

### T33: Marcações e "Por quê?"

**What**: Extrai `CompanyMarkers` (com "Não elegível para compra") e cria `WhyButton`.
**Where**: `apps/web/src/features/ranking/components/company-markers.tsx`
**Depends on**: T32
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-04, WEB-05, EDU-01, EDU-03

**Done when**:

- [x] WEB-04 coberto por teste nomeado com o ID
- [x] WEB-05 coberto por teste nomeado com o ID
- [x] EDU-01 coberto por teste nomeado com o ID
- [x] EDU-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): mostra marcações e explicações do ranking (RF-EDU-01)`

---

### T34: Tabela do ranking

**What**: `RankingTable` com colunas, selo Top 30, ordenação, busca, paginação, link do ticker e cabeçalhos semânticos.
**Where**: `apps/web/src/features/ranking/components/ranking-table.tsx`
**Depends on**: T33
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-02, WEB-03, WEB-07, WEB-09, WEB-10, WEB-18, WEB-19, WEB-22

**Done when**:

- [x] WEB-02 coberto por teste nomeado com o ID
- [x] WEB-03 coberto por teste nomeado com o ID
- [x] WEB-07 coberto por teste nomeado com o ID
- [x] WEB-09 coberto por teste nomeado com o ID
- [x] WEB-10 coberto por teste nomeado com o ID
- [x] WEB-18 coberto por teste nomeado com o ID
- [x] WEB-19 coberto por teste nomeado com o ID
- [x] WEB-22 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): mostra a tabela do ranking (RF-RNK-02)`

---

### T35: Cabeçalho do ranking

**What**: `RankingHeader` com data-base, versão, universo e parâmetros, e os botões de exportação.
**Where**: `apps/web/src/features/ranking/components/ranking-header.tsx`
**Depends on**: T34
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-06, EXP-01, EXP-02

**Done when**:

- [x] WEB-06 coberto por teste nomeado com o ID
- [x] EXP-01 coberto por teste nomeado com o ID
- [x] EXP-02 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): mostra o cabeçalho e a exportação do ranking (RF-RNK-02)`

---

### T36: Formulário de cálculo

**What**: `CalculateRankingForm` com data-base, "Calcular ranking" e "Calculando…".
**Where**: `apps/web/src/features/ranking/components/calculate-ranking-form.tsx`
**Depends on**: T35
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-12

**Done when**:

- [x] WEB-12 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): pede o cálculo do ranking (RF-RNK-03)`

---

### T37: Página do ranking

**What**: `RankingPage` com seletor, estados, toasts, rota `/ranking` e item na barra lateral.
**Where**: `apps/web/src/features/ranking/pages/ranking-page.tsx`
**Depends on**: T36
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-01, WEB-11, WEB-13, WEB-14, WEB-15, WEB-16, WEB-17, WEB-21

**Done when**:

- [x] WEB-01 coberto por teste nomeado com o ID
- [x] WEB-11 coberto por teste nomeado com o ID
- [x] WEB-13 coberto por teste nomeado com o ID
- [x] WEB-14 coberto por teste nomeado com o ID
- [x] WEB-15 coberto por teste nomeado com o ID
- [x] WEB-16 coberto por teste nomeado com o ID
- [x] WEB-17 coberto por teste nomeado com o ID
- [x] WEB-21 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): cria a tela de ranking (RF-RNK-02)`

---

### T38: Memória e histórico

**What**: `CalculationMemory` (contas com "Ver na CVM", preços, passos, marcações) e `PositionHistoryTable`.
**Where**: `apps/web/src/features/ranking/components/calculation-memory.tsx`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DET-07, DET-09, DET-10, HIS-01, HIS-02

**Done when**:

- [x] DET-07 coberto por teste nomeado com o ID
- [x] DET-09 coberto por teste nomeado com o ID
- [x] DET-10 coberto por teste nomeado com o ID
- [x] HIS-01 coberto por teste nomeado com o ID
- [x] HIS-02 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): mostra a memória de cálculo e o histórico (RF-IND-05)`

---

### T39: Página de detalhe

**What**: `CompanyCalculationPage` e rota `/ranking/:ticker`.
**Where**: `apps/web/src/features/ranking/pages/company-calculation-page.tsx`
**Depends on**: T38
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DET-05, DET-06, DET-08

**Done when**:

- [x] DET-05 coberto por teste nomeado com o ID
- [x] DET-06 coberto por teste nomeado com o ID
- [x] DET-08 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): cria a tela de detalhe da empresa (RF-IND-05)`

---

### T40: Página de comparação

**What**: `RankingComparisonPage` + componente e rota `/ranking/comparacao`.
**Where**: `apps/web/src/features/ranking/pages/ranking-comparison-page.tsx`
**Depends on**: T39
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: CMP-01, CMP-05, CMP-08, CMP-09

**Done when**:

- [x] CMP-01 coberto por teste nomeado com o ID
- [x] CMP-05 coberto por teste nomeado com o ID
- [x] CMP-08 coberto por teste nomeado com o ID
- [x] CMP-09 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): compara dois rankings (RF-RNK-03)`

---

### T41: E2E do ranking

**What**: `tests/ranking.e2e.ts`: calcular → Top 30 → detalhe → exportar, 360 px e aviso legal nas três rotas.
**Where**: `apps/e2e/tests/ranking.e2e.ts`
**Depends on**: T40
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-20, LEG-01

**Done when**:

- [x] WEB-20 coberto por teste nomeado com o ID
- [x] LEG-01 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter e2e test`

**Tests**: e2e
**Gate**: full

**Commit**: `test(e2e): percorre o fluxo do ranking (RF-RNK-02)`

---

### T42: Versões do algoritmo

**What**: Seção "## 7. Versões do algoritmo" no doc 03 com a entrada `1.0.0`.
**Where**: `docs/requisitos/03-especificacao-dos-calculos.md`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DOC-01

**Done when**:

- [x] DOC-01 conferido pela prova da Checks
- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `docs(screening): registra a versão 1.0.0 do algoritmo (RNF-PRE-05)`

---

### T43: Rota da comparação

**What**: `/ranking/comparacao` na lista de rotas de `frontend-react.md`.
**Where**: `.claude/rules/frontend-react.md`
**Depends on**: T42
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DOC-03

**Done when**:

- [x] DOC-03 conferido pela prova da Checks
- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `docs(web): acrescenta a rota da comparação`

---

### T44: Rastreabilidade

**What**: Marca os requisitos da E3 em `07-rastreabilidade.md` e cria o script que confere.
**Where**: `docs/requisitos/07-rastreabilidade.md`
**Depends on**: T43
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DOC-02

**Done when**:

- [x] DOC-02 conferido pela prova da Checks
- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `docs(screening): marca os requisitos da E3 como implementados`

---

## Checks

**C1** - The system SHALL atribuir `pos_ROC` ordenando ROC decrescente, com 1 para o maior ROC e empates na mesma posição pelo método "min" (1, 2, 2, 4). (RNK-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/magic-formula.ranker.spec.ts -t "RNK-01"`

**C2** - The system SHALL atribuir `pos_EY` ordenando EY decrescente, com 1 para o maior EY e empates na mesma posição pelo método "min". (RNK-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/magic-formula.ranker.spec.ts -t "RNK-02"`

**C3** - The system SHALL calcular `CombinedRank = pos_ROC + pos_EY`. (RNK-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/magic-formula.ranker.spec.ts -t "RNK-03"`

**C4** - The system SHALL ordenar por `CombinedRank` crescente e desempatar, nessa ordem, por maior EY, maior ROC e ticker em ordem alfabética. (RNK-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/magic-formula.ranker.spec.ts -t "RNK-04"`

**C5** - The system SHALL atribuir `finalPosition` de 1 a n, contígua e sem repetição, e `Decile = ceil(10 × finalPosition / n)`. (RNK-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/magic-formula.ranker.spec.ts -t "RNK-05"`

**C6** - WHEN o ranking recebe as empresas A–E do Caso 1 de 03 §3 THEN o sistema SHALL produzir as posições finais A=2, B=1, C=3, D=5, E=4 e as pontuações A=5, B=4, C=6, D=8, E=7. (RNK-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/magic-formula.ranker.spec.ts -t "RNK-06"`

**C7** - WHEN o ranking recebe X (ROC 20%, EY 10%) e Y (ROC 10%, EY 20%) THEN o sistema SHALL colocar Y em 1 e X em 2, ambas com pontuação 3. (RNK-07, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/magic-formula.ranker.spec.ts -t "RNK-07"`

**C8** - IF `ebitTtm` ≤ 0 THEN o sistema SHALL manter a empresa no ranking, na posição que a fórmula der, com a marcação `ebit_negativo`. (RNK-08, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/magic-formula.ranker.spec.ts -t "RNK-08"`

**C9** - The system SHALL compor o Top 30 com as 30 menores posições finais sem `ebit_negativo`; `resultado_recente` não tira a empresa do Top 30. (RNK-09, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/magic-formula.ranker.spec.ts -t "RNK-09"`

**C10** - IF há menos de 30 empresas sem `ebit_negativo` THEN o sistema SHALL pôr todas elas no Top 30. (RNK-10, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/magic-formula.ranker.spec.ts -t "RNK-10"`

**C11** - The system SHALL calcular o ranking com `Decimal`, sem converter ROC ou EY para `number`. (RNK-11, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/magic-formula.ranker.spec.ts -t "RNK-11"`

**C12** - WHEN o ranking recebe as mesmas empresas em ordem de entrada diferente THEN o sistema SHALL produzir as mesmas linhas na mesma ordem. (RNK-12, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/magic-formula.ranker.spec.ts -t "RNK-12"`

**C13** - WHEN o usuário pede o cálculo para uma data-base THEN o sistema SHALL calcular universo, indicadores e ranking e salvar um snapshot com data-base, parâmetros usados, versão do algoritmo, hash de conteúdo, data de criação e linhas. (SNP-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/application/use-cases/calculate-ranking/calculate-ranking.use-case.spec.ts -t "SNP-01"`

**C14** - The system SHALL guardar em cada linha: posição final, ticker, CNPJ, nome, setor, ROC, EY, `pos_ROC`, `pos_EY`, pontuação, decil, valor de mercado, liquidez, marcações, se está no Top 30 e a memória de cálculo. (SNP-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/application/use-cases/calculate-ranking/calculate-ranking.use-case.spec.ts -t "SNP-02"`

**C15** - The system SHALL guardar `algorithmVersion` em semver, `1.0.0` nesta etapa. (SNP-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/model/ranking-snapshot.aggregate.spec.ts -t "SNP-03"`

**C16** - WHEN o cálculo é repetido com os mesmos dados, parâmetros e versão THEN o sistema SHALL produzir o mesmo hash de conteúdo. (SNP-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/application/use-cases/calculate-ranking/calculate-ranking.use-case.spec.ts -t "SNP-04"`

**C17** - IF já existe snapshot com a mesma data-base e o mesmo hash de conteúdo THEN o sistema SHALL devolver esse snapshot com HTTP 200, sem criar outro. (SNP-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "SNP-05"`

**C18** - WHEN o cálculo gera um hash novo THEN o sistema SHALL criar o snapshot e responder HTTP 201. (SNP-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "SNP-06"`

**C19** - The system SHALL não oferecer nenhuma operação que altere ou apague um snapshot ou suas linhas. (SNP-07, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "SNP-07"`

**C20** - IF a data-base pedida é posterior a hoje THEN o sistema SHALL responder HTTP 422 com Problem Details em pt-BR e não criar snapshot. (SNP-08, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "SNP-08"`

**C21** - IF não há cotação até a data-base THEN o sistema SHALL responder HTTP 422 com Problem Details em pt-BR e não criar snapshot. (SNP-09, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "SNP-09"`

**C22** - WHEN a data-base é omitida THEN o sistema SHALL usar o último pregão importado. (SNP-10, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/application/use-cases/calculate-ranking/calculate-ranking.use-case.spec.ts -t "SNP-10"`

**C23** - IF o universo da data-base não tem nenhuma elegível THEN o sistema SHALL salvar o snapshot com zero linhas e tamanho de universo 0. (SNP-11, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/application/use-cases/calculate-ranking/calculate-ranking.use-case.spec.ts -t "SNP-11"`

**C24** - The system SHALL listar os snapshots do mais recente para o mais antigo por data de criação, com id, data-base, data de criação, versão do algoritmo e tamanho do universo. (SNP-12, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "SNP-12"`

**C25** - IF o snapshot pedido não existe THEN o sistema SHALL responder HTTP 404 com Problem Details em pt-BR. (SNP-13, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "SNP-13"`

**C26** - The system SHALL usar só dados com `receivedAt` ≤ data-base e cotações ≤ data-base no snapshot, herdando o point-in-time da E2. (SNP-14, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "SNP-14"`

**C27** - WHEN um snapshot é criado THEN o sistema SHALL registrar no log `ranking.calculated` com data-base, id, tamanho do universo, tempo em ms e se foi reaproveitado. (SNP-15, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/application/use-cases/calculate-ranking/calculate-ranking.use-case.spec.ts -t "SNP-15"`

**C28** - WHEN o usuário abre `/ranking` THEN o sistema SHALL mostrar o snapshot mais recente, ou o da query `?snapshot=<id>` quando informado. (WEB-01, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/ranking-page.test.tsx -t "WEB-01"`

**C29** - The system SHALL mostrar na tabela as colunas posição final, ticker, nome, setor, ROC, EY, pos. ROC, pos. EY, pontuação, decil, valor de mercado, liquidez e marcações. (WEB-02, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/ranking-table.test.tsx -t "WEB-02"`

**C30** - The system SHALL destacar as linhas do Top 30 com o selo "Top 30". (WEB-03, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/ranking-table.test.tsx -t "WEB-03"`

**C31** - The system SHALL mostrar a marcação `ebit_negativo` com o selo "Não elegível para compra". (WEB-04, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/company-markers.test.tsx -t "WEB-04"`

**C32** - The system SHALL mostrar a marcação `resultado_recente` com o ícone de alerta da E2 e as demais marcações da E2 com os mesmos selos. (WEB-05, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/company-markers.test.tsx -t "WEB-05"`

**C33** - The system SHALL mostrar no cabeçalho a data-base, a versão do algoritmo, o tamanho do universo e os parâmetros usados no snapshot. (WEB-06, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/ranking-header.test.tsx -t "WEB-06"`

**C34** - WHEN o usuário clica no cabeçalho de uma coluna THEN o sistema SHALL ordenar por ela, alternando crescente e decrescente, e marcar a coluna com `aria-sort`. (WEB-07, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/ranking-table.test.tsx -t "WEB-07"`

**C35** - WHEN o usuário digita na busca THEN o sistema SHALL mostrar só as linhas cujo ticker ou nome contém o texto, sem diferenciar maiúsculas, minúsculas e acentos. (WEB-08, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/lib/ranking-table-model.test.ts -t "WEB-08"`

**C36** - The system SHALL paginar a tabela em 50 linhas, com "Página X de Y" e botões anterior e próxima. (WEB-09, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/ranking-table.test.tsx -t "WEB-09"`

**C37** - WHEN a busca ou a ordenação muda THEN o sistema SHALL voltar para a página 1. (WEB-10, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/ranking-table.test.tsx -t "WEB-10"`

**C38** - WHEN o usuário escolhe outro snapshot no seletor THEN o sistema SHALL mostrar esse snapshot e pôr o id em `?snapshot=<id>`. (WEB-11, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/ranking-page.test.tsx -t "WEB-11"`

**C39** - WHEN o usuário usa "Calcular ranking" com uma data-base THEN o sistema SHALL chamar o cálculo, desabilitar o botão com o texto "Calculando…" até a resposta e, ao fim, mostrar o snapshot devolvido. (WEB-12, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/calculate-ranking-form.test.tsx -t "WEB-12"`

**C40** - WHEN o cálculo devolve um snapshot já existente THEN o sistema SHALL mostrar o toast "Os dados não mudaram: este é o mesmo ranking de DD/MM/AAAA" com a data de criação do snapshot. (WEB-13, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/ranking-page.test.tsx -t "WEB-13"`

**C41** - IF o cálculo falha THEN o sistema SHALL mostrar um toast com o `detail` do Problem Details e manter o snapshot que estava na tela. (WEB-14, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/ranking-page.test.tsx -t "WEB-14"`

**C42** - WHILE não existe nenhum snapshot the system SHALL mostrar "Nenhum ranking calculado ainda" e o botão "Calcular ranking". (WEB-15, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/ranking-page.test.tsx -t "WEB-15"`

**C43** - WHILE o snapshot carrega the system SHALL mostrar skeletons no lugar do cabeçalho e da tabela. (WEB-16, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/ranking-page.test.tsx -t "WEB-16"`

**C44** - IF a leitura do snapshot falha THEN o sistema SHALL mostrar a mensagem de erro com o botão "Tentar novamente". (WEB-17, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/ranking-page.test.tsx -t "WEB-17"`

**C45** - WHEN o usuário clica no ticker de uma linha THEN o sistema SHALL abrir `/ranking/:ticker?snapshot=<id>`. (WEB-18, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/ranking-table.test.tsx -t "WEB-18"`

**C46** - The system SHALL formatar números como `1.234,56`, percentuais como `16,67%`, datas como `DD/MM/AAAA` e dinheiro com `R$` (RNF-USA-01). (WEB-19, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/ranking-table.test.tsx src/features/ranking/components/ranking-header.test.tsx -t "WEB-19"`

**C47** - WHILE a janela tem 360 px de largura the system SHALL não rolar a página na horizontal; a tabela rola dentro do próprio contêiner. (WEB-20, AC 1)
Proof: `cd apps/e2e && pnpm exec playwright test tests/ranking.e2e.ts -g "WEB-20"`

**C48** - The system SHALL mostrar o item "Ranking" na barra lateral, apontando para `/ranking`. (WEB-21, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/app/layouts/app-shell.test.tsx -t "WEB-21"`

**C49** - The system SHALL usar cabeçalhos de tabela com `<th scope="col">` e permitir ordenar, buscar, paginar e calcular só com o teclado (RNF-USA-03). (WEB-22, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/ranking-table.test.tsx -t "WEB-22"`

**C50** - The system SHALL guardar na memória de cada linha as contas CVM usadas, cada uma com código, descrição, valor, tipo de documento (ITR ou DFP), `referenceDate`, `version`, `receivedAt` e link do documento (`LINK_DOC`). (DET-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/calculation-memory.factory.spec.ts -t "DET-01"`

**C51** - The system SHALL guardar na memória, por ticker usado no valor de mercado, o preço, a data do pregão e a quantidade de ações em circulação. (DET-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/calculation-memory.factory.spec.ts -t "DET-02"`

**C52** - The system SHALL guardar na memória cada passo da fórmula com o valor obtido: EBIT LTM (com os termos do LTM quando vem de ITR), CGL, capital tangível, ROC, valor de mercado, dívida líquida, EV e EY. (DET-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/calculation-memory.factory.spec.ts -t "DET-03"`

**C53** - The system SHALL guardar na memória os valores de `pos_ROC`, `pos_EY`, pontuação, posição final e decil. (DET-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/calculation-memory.factory.spec.ts -t "DET-04"`

**C54** - WHEN o usuário abre `/ranking/:ticker?snapshot=<id>` THEN o sistema SHALL mostrar a memória de cálculo da empresa nesse snapshot. (DET-05, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/company-calculation-page.test.tsx -t "DET-05"`

**C55** - WHEN o usuário abre `/ranking/:ticker` sem snapshot THEN o sistema SHALL usar o snapshot mais recente. (DET-06, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/company-calculation-page.test.tsx -t "DET-06"`

**C56** - The system SHALL mostrar cada valor de conta com um link "Ver na CVM" para o `LINK_DOC`, aberto em nova aba. (DET-07, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/calculation-memory.test.tsx -t "DET-07"`

**C57** - IF o ticker não está no snapshot THEN o sistema SHALL responder HTTP 404 e a tela SHALL mostrar "Empresa fora deste ranking" com o link de volta para `/ranking`. (DET-08, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/company-calculation-page.test.tsx -t "DET-08"`

**C58** - WHERE a empresa tem marcações the system SHALL mostrá-las no topo do detalhe com os mesmos selos da tabela. (DET-09, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/calculation-memory.test.tsx -t "DET-09"`

**C59** - The system SHALL mostrar os valores da memória sem arredondar além da formatação: dinheiro com 2 casas e percentuais com 2 casas. (DET-10, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/calculation-memory.test.tsx -t "DET-10"`

**C60** - WHEN o usuário usa "Exportar CSV" THEN o sistema SHALL baixar `ranking-AAAA-MM-DD.csv` do snapshot na tela. (EXP-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "EXP-01"`

**C61** - WHEN o usuário usa "Exportar XLSX" THEN o sistema SHALL baixar `ranking-AAAA-MM-DD.xlsx` do snapshot na tela. (EXP-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "EXP-02"`

**C62** - The system SHALL exportar todas as colunas da tabela, o selo Top 30 e a memória resumida: EBIT LTM, CGL, imobilizado, capital tangível, valor de mercado, dívida líquida, EV, data de referência, versão e data de entrega da demonstração. (EXP-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/infrastructure/exporters/csv-ranking.exporter.spec.ts -t "EXP-03"`

**C63** - The system SHALL escrever o CSV em UTF-8 com BOM, separador `;`, decimal com vírgula e datas `DD/MM/AAAA`. (EXP-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/infrastructure/exporters/csv-ranking.exporter.spec.ts -t "EXP-04"`

**C64** - The system SHALL escrever o XLSX com a aba "Ranking" e a aba "Parâmetros", esta com data-base, versão do algoritmo e parâmetros do snapshot. (EXP-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/infrastructure/exporters/xlsx-ranking.exporter.spec.ts -t "EXP-05"`

**C65** - The system SHALL incluir o aviso legal de RNF-LEG-01, palavra por palavra, na primeira linha do CSV e nas duas abas do XLSX. (EXP-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/infrastructure/exporters/csv-ranking.exporter.spec.ts -t "EXP-06"`

**C66** - The system SHALL exportar as linhas na ordem da posição final. (EXP-07, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/infrastructure/exporters/csv-ranking.exporter.spec.ts -t "EXP-07"`

**C67** - IF o formato pedido não é `csv` nem `xlsx` THEN o sistema SHALL responder HTTP 400 com Problem Details. (EXP-08, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "EXP-08"`

**C68** - WHEN o usuário escolhe um snapshot "de" e um "para" em `/ranking/comparacao` THEN o sistema SHALL mostrar quem entrou no Top 30, quem saiu do Top 30 e a variação da posição final de toda empresa presente nos dois. (CMP-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/ranking-snapshot.comparator.spec.ts -t "CMP-01"`

**C69** - The system SHALL calcular a variação como `posição em "de" − posição em "para"`, positiva quando a empresa subiu. (CMP-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/ranking-snapshot.comparator.spec.ts -t "CMP-02"`

**C70** - The system SHALL listar quem subiu e quem desceu ordenado pela variação absoluta decrescente, com desempate por ticker. (CMP-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/ranking-snapshot.comparator.spec.ts -t "CMP-03"`

**C71** - The system SHALL listar à parte as empresas que estão em só um dos dois snapshots, como "Só em DD/MM/AAAA". (CMP-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/ranking-snapshot.comparator.spec.ts -t "CMP-04"`

**C72** - IF os dois snapshots escolhidos são o mesmo THEN o sistema SHALL mostrar "Escolha dois rankings diferentes" sem chamar a API. (CMP-05, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/ranking-comparison-page.test.tsx -t "CMP-05"`

**C73** - IF um dos snapshots não existe THEN o sistema SHALL responder HTTP 404 com Problem Details. (CMP-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "CMP-06"`

**C74** - The system SHALL calcular a comparação na API, não na tela. (CMP-07, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshots.int-spec.ts -t "CMP-07"`

**C75** - The system SHALL pôr os ids escolhidos em `?de=<id>&para=<id>` e abrir a comparação a partir desses parâmetros. (CMP-08, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/ranking-comparison-page.test.tsx -t "CMP-08"`

**C76** - WHILE há menos de dois snapshots the system SHALL mostrar "É preciso ter dois rankings calculados para comparar". (CMP-09, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/ranking-comparison-page.test.tsx -t "CMP-09"`

**C77** - WHEN o usuário abre o detalhe de uma empresa THEN o sistema SHALL mostrar uma tabela com data-base, data de criação, posição final, decil e se estava no Top 30, para cada snapshot. (HIS-01, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/position-history-table.test.tsx -t "HIS-01"`

**C78** - IF a empresa não está num snapshot THEN o sistema SHALL mostrar "Fora do ranking" na linha desse snapshot. (HIS-02, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/position-history-table.test.tsx -t "HIS-02"`

**C79** - The system SHALL ordenar o histórico por data-base decrescente e, na mesma data-base, por data de criação decrescente. (HIS-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/ranking-snapshot.reader.int-spec.ts -t "HIS-03"`

**C80** - The system SHALL ter um botão "Por quê?" junto de ROC, EY, pontuação, posição final, Top 30 e "Não elegível para compra", que abre uma explicação curta com a referência ao livro. (EDU-01, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/why-button.test.tsx -t "EDU-01"`

**C81** - The system SHALL mostrar a referência como "Livro, p. N" pelo componente `BookReference`, com as páginas da tabela de assumptions. (EDU-02, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/components/common/book-reference.test.tsx -t "EDU-02"`

**C82** - The system SHALL abrir e fechar a explicação pelo teclado, com `aria-label` no botão. (EDU-03, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/why-button.test.tsx -t "EDU-03"`

**C83** - The system SHALL mostrar o aviso legal de RNF-LEG-01 em `/ranking`, `/ranking/comparacao` e `/ranking/:ticker`. (LEG-01, AC 1)
Proof: `cd apps/e2e && pnpm exec playwright test tests/ranking.e2e.ts -g "LEG-01"`

**C84** - WHEN o cálculo roda sobre a base real em `data/app.db` THEN o sistema SHALL criar o snapshot em ≤ 5 s, medido do pedido à resposta. (PER-01, AC 1)
Proof: `pnpm --filter api proof:ranking`

**C85** - The system SHALL ter, no fim do doc 03, a seção "Versões do algoritmo" com a entrada `1.0.0`. (DOC-01, AC 1)
Proof: `grep -q '^## 7. Versões do algoritmo' docs/requisitos/03-especificacao-dos-calculos.md && grep -q '1.0.0' docs/requisitos/03-especificacao-dos-calculos.md`

**C86** - The system SHALL marcar RF-RNK-01 a 04, RF-IND-05, RF-EXP-01, RF-EDU-01 e RF-EDU-04 como implementados em `07-rastreabilidade.md`. (DOC-02, AC 1)
Proof: `python3 -I .specs/features/e3-ranking/scripts/confere-rastreabilidade.py`

**C87** - The system SHALL acrescentar `/ranking/comparacao` à lista de rotas de `frontend-react.md`. (DOC-03, AC 1)
Proof: `grep -q '/ranking/comparacao' .claude/rules/frontend-react.md`

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** Execução por lotes de subagentes, proposta na pergunta de aprovação - user: "yes"
**Dispatched:** Lote 1 (Phase 1, T1-T5) sent at HEAD 64a369d; returned, HEAD 0c8d34b; Lote 2 (Phase 2, T6-T11) sent at HEAD 0c8d34b; returned, HEAD 0f9108b; Lote 3 (Phase 3, T12-T18) sent at HEAD 0f9108b; returned, HEAD 618278c; Lote 4 (Phase 4, T19-T24) sent at HEAD 618278c; returned, HEAD 8c340e1; Lote 5 (Phase 5, T25-T29) sent at HEAD 8c340e1; returned, HEAD 7d4adaa; Lote 6 (Phase 6, T30-T37) sent at HEAD 7d4adaa; returned, HEAD 2d113e1; Lote 7 (Phases 7-8, T38-T44) sent at HEAD 2d113e1; returned with T44 uncommitted, closed by the orchestrator at cd4416b; Verifier sent at HEAD bb3ef05; returned FAIL (5 findings), fixed in 5e243a1..0f1b543; round 2 at 04ba1c3: 91 pass, 7 mutations killed; validate_verification 0 errors
**Walked:** 2026-11-16, HEAD bb3ef05, `pnpm dev` on `data/app.db` (snapshot 13/11/2026, universe 110), Playwright at 1280×900 and 360×800. Ranking: Início → menu "Ranking" shows 50 rows, Top 30 badges, parameters card, Exportar CSV/XLSX. Detail: first ticker link (TEND3) opens `/ranking/TEND3?snapshot=…` with "Passos do cálculo", positions, CVM accounts, prices and history. Comparison: `/ranking/comparacao` with one snapshot shows "É preciso ter dois rankings calculados para comparar". No page errors; `scrollWidth` ≤ viewport on all three routes at 360 px. Seen: the snapshot select truncates its label ("…10:5") at 1280 px

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7 → Phase 8
```

Execution is strictly sequential - there is no intra-phase parallelism.
