# E4a — Plano de carteira e lotes Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/e4a-plano-lotes/design.md`
**Status**: Approved
**Approved**: 2026-11-16 - user: "approved"
**Mutations**: 5
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm depcruise`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `AGENTS.md`, `.claude/rules/testing.md`, `.claude/rules/patterns.md`, `apps/api/vitest.config.ts`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| Domínio de `portfolio` e `market-data` | unit | ≥ 90% de linhas e branches; 1:1 com os critérios; sem mocks; builders (`aPortfolioPlan()`, `aRankingForSelection()`) | `apps/api/src/modules/*/domain/**/*.spec.ts` | `pnpm --filter api test` |
| Aplicação, ACL e exportadores | unit | Fakes (`apps/api/test/fakes`), `FixedClock`; feliz, borda e erro | `apps/api/src/modules/*/{application,infrastructure}/**/*.spec.ts`, `apps/api/src/shared/**/*.spec.ts` | `pnpm --filter api test` |
| `@mf/contracts` | unit | Aceita o válido e rejeita o inválido | `packages/contracts/src/**/*.spec.ts` | `pnpm --filter @mf/contracts test` |
| Persistência, facade e HTTP | integration | Cada rota: feliz, borda e erro; SQLite temporário | `apps/api/test/integration/*.int-spec.ts` | `pnpm --filter api test:int` |
| Web | unit | Cada estado e cada controle; MSW | `apps/web/src/**/*.test.ts(x)` | `pnpm --filter web test` |
| Fluxo da carteira | e2e | Criar plano → recomendação → confirmação; aviso legal; 360 px | `apps/e2e/tests/*.e2e.ts` | `pnpm --filter e2e test` |
| Dependências e documentação | none | Gate de build | - | build gate only |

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

### Phase 1: Feriados no `market-data` e base

```
T1 → T2 → T3 → T4 → T5 → T6 → T7
```

### Phase 2: Domínio do `portfolio`: valores e serviços

```
T8 → T9 → T10 → T11 → T12
```

### Phase 3: Domínio do `portfolio`: agregado

```
T13 → T14 → T15 → T16
```

### Phase 4: Aplicação do `portfolio`

```
T17 → T18 → T19 → T20 → T21
```

### Phase 5: Infraestrutura

```
T22 → T23 → T24 → T25 → T26
```

### Phase 6: Contratos e HTTP

```
T27 → T28 → T29 → T30 → T31
```

### Phase 7: Web: plano

```
T32 → T33 → T34 → T35 → T36 → T37 → T38
```

### Phase 8: Web: lote e feriados

```
T39 → T40 → T41 → T42 → T43 → T44
```

### Phase 9: Fluxo e documentação

```
T45 → T46
```

---

## Task Breakdown

### T1: Dependência `pdfkit`

**What**: Instala `pdfkit` (runtime) e `@types/pdfkit` (dev) na API, versões exatas no lockfile (AD-012).
**Where**: `apps/api/package.json`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `chore(deps): adiciona pdfkit à API (RF-EXP-02)`

---

### T2: ADR-0002 dos feriados

**What**: Escreve o ADR-0002 (feriados B3 no `market-data`, AD-014) e atualiza a linha do `review-calendar`/`market-data` em `AGENTS.md` e `.claude/rules/ddd.md`.
**Where**: `docs/adr/0002-feriados-b3-no-market-data.md`
**Depends on**: T1
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `docs(repo): registra os feriados B3 no market-data (ADR-0002)`

---

### T3: Entidade `B3Holiday`

**What**: `B3Holiday.create({ date, description })` recusa sábado e domingo com `HolidayOnWeekendError`; erros `HolidayAlreadyExistsError` e `HolidayNotFoundError`.
**Where**: `apps/api/src/modules/market-data/domain/model/b3-holiday.entity.ts`
**Depends on**: T2
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: HOL-05

**Done when**:

- [x] HOL-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): cria a entidade de feriado da B3 (RF-CFG-02)`

---

### T4: Tabela e repositório de feriados

**What**: Modelo `B3HolidayRow` (`market_data_b3_holiday`), migração com os feriados de 2026 e 2027 da spec, repositório Prisma e mapper (`findByDate`, `findBetween`, `save`, `delete`).
**Where**: `apps/api/src/modules/market-data/infrastructure/persistence/prisma-b3-holiday.repository.ts`
**Depends on**: T3
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: HOL-01

**Done when**:

- [x] HOL-01 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): guarda os feriados da B3 de 2026 e 2027 (RF-CFG-02)`

---

### T5: Casos de uso de feriados

**What**: `AddB3HolidayUseCase`, `RemoveB3HolidayUseCase` e `ListB3HolidaysHandler` (por ano, em ordem de data), com repositório fake.
**Where**: `apps/api/src/modules/market-data/application/use-cases/add-b3-holiday/add-b3-holiday.use-case.ts`
**Depends on**: T4
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: HOL-04

**Done when**:

- [x] HOL-04 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): inclui e remove feriados da B3 (RF-CFG-02)`

---

### T6: API de feriados e facade

**What**: DTOs em `@mf/contracts/market-data/b3-holiday.dto.ts`, `B3HolidaysController` (`GET ?year`, `POST`, `DELETE /:date`) e `MarketDataFacade.holidaysBetween(from, to)`.
**Where**: `apps/api/src/modules/market-data/presentation/http/b3-holidays.controller.ts`
**Depends on**: T5
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: HOL-02, HOL-03

**Done when**:

- [x] HOL-02 coberto por teste nomeado com o ID
- [x] HOL-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): expõe os feriados da B3 (RF-CFG-02)`

---

### T7: Escritor CSV compartilhado

**What**: Extrai BOM, `;`, CRLF, aspas, vírgula decimal e data `DD/MM/AAAA` de `csv-ranking.exporter.ts` para `shared/infrastructure/files/csv-writer.ts`; o exportador da E3 passa a usá-lo, com os testes da E3 verdes.
**Where**: `apps/api/src/shared/infrastructure/files/csv-writer.ts`
**Depends on**: T6
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `refactor(api): extrai a escrita de CSV para o shared`

---

### T8: Parâmetros do plano

**What**: `TargetPortfolioSize` (20–30), `TrancheIntervalMonths` (2 ou 3), `TaxRegime` e `PlanSettings.create(input, today)` com PLN-03 a PLN-06, (L−1)·k ≤ 10 e `Decimal` no capital e no aporte.
**Where**: `apps/api/src/modules/portfolio/domain/value-objects/plan-settings.vo.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): valida os parâmetros do plano (RF-CAR-01)`

---

### T9: Calendário de dias úteis

**What**: `BusinessDayCalendar.of(holidays, yearsWithHolidays)` com `nextBusinessDayOnOrAfter(date)` e `isYearCovered(year)`.
**Where**: `apps/api/src/modules/portfolio/domain/value-objects/business-day-calendar.vo.ts`
**Depends on**: T8
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SCH-09

**Done when**:

- [x] SCH-09 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): calcula o próximo dia útil da B3 (RF-CFG-02)`

---

### T10: Fábrica do cronograma

**What**: `TrancheScheduleFactory.build(settings)`: L = ceil(N/7), tamanhos maiores primeiro, capital `total × tamanho / N`, data-base `startDate + i × k meses`; a data ajustada vem do calendário.
**Where**: `apps/api/src/modules/portfolio/domain/services/tranche-schedule.factory.ts`
**Depends on**: T9
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SCH-01, SCH-02, SCH-03, SCH-04, SCH-05, SCH-06, SCH-07, SCH-08

**Done when**:

- [x] SCH-01 coberto por teste nomeado com o ID
- [x] SCH-02 coberto por teste nomeado com o ID
- [x] SCH-03 coberto por teste nomeado com o ID
- [x] SCH-04 coberto por teste nomeado com o ID
- [x] SCH-05 coberto por teste nomeado com o ID
- [x] SCH-06 coberto por teste nomeado com o ID
- [x] SCH-07 coberto por teste nomeado com o ID
- [x] SCH-08 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): gera o cronograma de lotes (RF-CAR-02)`

---

### T11: Política de seleção

**What**: `TrancheSelectionPolicy.select({ ranking, heldCnpjs, excludedCnpjs, size })` percorre por posição final pulando carteira, `ebit_negativo`, sem preço e `resultado_recente` com bloqueio; devolve menos quando faltam aptas.
**Where**: `apps/api/src/modules/portfolio/domain/services/tranche-selection.policy.ts`
**Depends on**: T10
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: REC-02, REC-09

**Done when**:

- [x] REC-02 coberto por teste nomeado com o ID
- [x] REC-09 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): seleciona as ações do lote pelo ranking (RF-CAR-03)`

---

### T12: Quantidades sugeridas

**What**: `EqualWeightQuantitySizer.size({ capital, count, price, allowFractionalShares })` com floor, lote de 100 e valor; sobra do lote.
**Where**: `apps/api/src/modules/portfolio/domain/services/equal-weight-quantity.sizer.ts`
**Depends on**: T11
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: REC-03, REC-04, REC-05, REC-07

**Done when**:

- [x] REC-03 coberto por teste nomeado com o ID
- [x] REC-04 coberto por teste nomeado com o ID
- [x] REC-05 coberto por teste nomeado com o ID
- [x] REC-07 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): sugere quantidades com peso igual (RF-CAR-03)`

---

### T13: Agregado `PortfolioPlan`: criação

**What**: `PortfolioPlan.create` (aceite obrigatório, lotes da fábrica, `acknowledgedAt`), `restore`, `scheduledTranches(calendar)` com situação Pendente/Recomendado/Comprado e `canBeDeleted`.
**Where**: `apps/api/src/modules/portfolio/domain/model/portfolio-plan.aggregate.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): cria o agregado do plano de carteira (RF-CAR-01)`

---

### T14: Recomendação no agregado

**What**: `recommendTranche(n, ranking, calendar, today)` e `regenerateTranche`: só o próximo lote pendente, grava data ajustada e snapshot, trava após a primeira confirmação ou "Não comprei"; nunca recomenda `ebit_negativo` nem empresa da carteira.
**Where**: `apps/api/src/modules/portfolio/domain/model/tranche.entity.ts`
**Depends on**: T13
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: REC-13, REC-15

**Done when**:

- [x] REC-13 coberto por teste nomeado com o ID
- [x] REC-15 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): recomenda o lote no agregado (RF-CAR-03)`

---

### T15: Compras no agregado

**What**: `confirmPurchase`, `confirmTrancheAsSuggested`, `editPurchase`; venda prevista = compra + 12 meses no próximo dia útil; lote "Comprado"; recusa empresa já na carteira; evento `PurchaseConfirmed`.
**Where**: `apps/api/src/modules/portfolio/domain/model/position.entity.ts`
**Depends on**: T14
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: BUY-01, BUY-02, BUY-04, BUY-06, BUY-07

**Done when**:

- [x] BUY-01 coberto por teste nomeado com o ID
- [x] BUY-02 coberto por teste nomeado com o ID
- [x] BUY-04 coberto por teste nomeado com o ID
- [x] BUY-06 coberto por teste nomeado com o ID
- [x] BUY-07 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): confirma compras e cria posições (RF-CAR-04)`

---

### T16: Desvios no agregado

**What**: `markNotBought` (desvio pulada + substituta), `useSubstitute`, `addOffListPurchase` (desvio fora da lista), `deviationCount`; evento `DeviationRegistered`.
**Where**: `apps/api/src/modules/portfolio/domain/model/deviation.entity.ts`
**Depends on**: T15
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DEV-02, DEV-03, DEV-04

**Done when**:

- [x] DEV-02 coberto por teste nomeado com o ID
- [x] DEV-03 coberto por teste nomeado com o ID
- [x] DEV-04 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): registra desvios do plano (RF-CAR-07)`

---

### T17: Criar e excluir o plano

**What**: Porta `PortfolioPlanRepository` + fake em memória, porta `HolidayCalendarProvider` + fake; `CreatePortfolioPlanUseCase` (PLN-11) e `DeletePortfolioPlanUseCase` (PLN-13).
**Where**: `apps/api/src/modules/portfolio/application/use-cases/create-portfolio-plan/create-portfolio-plan.use-case.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): cria e exclui o plano (RF-CAR-01)`

---

### T18: Gerar a recomendação

**What**: Porta `RankingProvider` + fake; `GenerateTrancheRecommendationUseCase` pede o ranking no último pregão ≤ min(hoje, data do lote) e grava a recomendação.
**Where**: `apps/api/src/modules/portfolio/application/use-cases/generate-tranche-recommendation/generate-tranche-recommendation.use-case.ts`
**Depends on**: T17
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: REC-01

**Done when**:

- [x] REC-01 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): gera a recomendação do lote (RF-CAR-03)`

---

### T19: Confirmar compras

**What**: `ConfirmPurchaseUseCase`, `ConfirmTrancheAsSuggestedUseCase` (hoje, quantidade sugerida, preço de referência, custos 0) e `EditPurchaseUseCase`; publica `portfolio.purchase-confirmed` depois do commit.
**Where**: `apps/api/src/modules/portfolio/application/use-cases/confirm-purchase/confirm-purchase.use-case.ts`
**Depends on**: T18
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: BUY-03, BUY-10

**Done when**:

- [x] BUY-03 coberto por teste nomeado com o ID
- [x] BUY-10 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): confirma as compras do lote (RF-CAR-04)`

---

### T20: Casos de uso de desvio

**What**: `MarkNotBoughtUseCase`, `UseSubstituteUseCase` e `AddOffListPurchaseUseCase`; publica `portfolio.deviation-registered`.
**Where**: `apps/api/src/modules/portfolio/application/use-cases/mark-not-bought/mark-not-bought.use-case.ts`
**Depends on**: T19
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DEV-07

**Done when**:

- [x] DEV-07 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): registra pulos e compras fora da lista (RF-CAR-07)`

---

### T21: Consultas do plano e do lote

**What**: `GetPortfolioPlanHandler` (lotes com datas ajustadas na leitura, posições, desvios, anos sem feriados) e `GetTrancheHandler` (itens, total, sobra, aviso de antecipação).
**Where**: `apps/api/src/modules/portfolio/application/queries/get-portfolio-plan/get-portfolio-plan.handler.ts`
**Depends on**: T20
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: HOL-06

**Done when**:

- [x] HOL-06 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): consulta o plano e o lote (RF-CAR-02)`

---

### T22: Facade do `screening`

**What**: `ScreeningFacade.rankingOnOrBefore(date)`: último pregão ≤ data, `CalculateRankingUseCase`, linhas com preço e pregão do ticker representativo e `blockRecentResults`; exportada em `index.ts`.
**Where**: `apps/api/src/modules/screening/screening.facade.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(screening): expõe o ranking a outros contextos (RF-CAR-03)`

---

### T23: Persistência do plano

**What**: `portfolio.prisma` (5 tabelas), migração, `PrismaPortfolioPlanRepository` e mapper (`Decimal` ⇄ `TEXT`), exclusão em cascata na mesma transação.
**Where**: `apps/api/src/modules/portfolio/infrastructure/persistence/prisma-portfolio-plan.repository.ts`
**Depends on**: T22
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(portfolio): persiste o plano de carteira (RF-CAR-01)`

---

### T24: ACLs do `portfolio`

**What**: `ScreeningRankingProviderAdapter` (traduz `PublicRanking` e `NoQuotesError`) e `MarketDataHolidayCalendarAdapter`.
**Where**: `apps/api/src/modules/portfolio/infrastructure/adapters/screening-ranking-provider.adapter.ts`
**Depends on**: T23
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): liga o plano ao ranking e aos feriados (RF-CAR-03)`

---

### T25: Exportador CSV do lote

**What**: `CsvTranchePurchasesExporter` com o escritor CSV compartilhado: aviso legal, ticker, quantidade, preço de referência e valor.
**Where**: `apps/api/src/modules/portfolio/infrastructure/exporters/csv-tranche-purchases.exporter.ts`
**Depends on**: T24
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: EXP-02

**Done when**:

- [x] EXP-02 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): exporta a lista de compras em CSV (RF-EXP-02)`

---

### T26: Exportador PDF do lote

**What**: `PdfTranchePurchasesExporter` com `pdfkit`: número e data do lote, pregão de referência, tabela, total, sobra e aviso legal.
**Where**: `apps/api/src/modules/portfolio/infrastructure/exporters/pdf-tranche-purchases.exporter.ts`
**Depends on**: T25
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: EXP-03

**Done when**:

- [x] EXP-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(portfolio): exporta a lista de compras em PDF (RF-EXP-02)`

---

### T27: Contratos do `portfolio`

**What**: Schemas Zod em `@mf/contracts/portfolio/` (criar plano, plano, lote, item, compra, posição, desvio).
**Where**: `packages/contracts/src/portfolio/portfolio-plan.dto.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(contracts): define os DTOs da carteira (RF-CAR-01)`

---

### T28: Rotas do plano

**What**: `PortfolioPlanController` (`GET|POST|DELETE /api/v1/portfolio-plan`), presenters, `PortfolioModule` e registro no `AppModule`.
**Where**: `apps/api/src/modules/portfolio/presentation/http/portfolio-plan.controller.ts`
**Depends on**: T27
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: PLN-03, PLN-04, PLN-05, PLN-06, PLN-09, PLN-10, PLN-11, PLN-12, PLN-13, PLN-15

**Done when**:

- [x] PLN-03 coberto por teste nomeado com o ID
- [x] PLN-04 coberto por teste nomeado com o ID
- [x] PLN-05 coberto por teste nomeado com o ID
- [x] PLN-06 coberto por teste nomeado com o ID
- [x] PLN-09 coberto por teste nomeado com o ID
- [x] PLN-10 coberto por teste nomeado com o ID
- [x] PLN-11 coberto por teste nomeado com o ID
- [x] PLN-12 coberto por teste nomeado com o ID
- [x] PLN-13 coberto por teste nomeado com o ID
- [x] PLN-15 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(portfolio): expõe a criação e a exclusão do plano (RF-CAR-01)`

---

### T29: Rotas do lote

**What**: `TranchesController`: `GET /tranches/:n` e `POST /tranches/:n/recommendation`.
**Where**: `apps/api/src/modules/portfolio/presentation/http/tranches.controller.ts`
**Depends on**: T28
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: REC-10, REC-11

**Done when**:

- [x] REC-10 coberto por teste nomeado com o ID
- [x] REC-11 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(portfolio): expõe a recomendação do lote (RF-CAR-03)`

---

### T30: Rotas de compras e desvios

**What**: `PurchasesController`: confirmar item, confirmar sugeridos, editar posição, "Não comprei", substituta e compra fora da lista.
**Where**: `apps/api/src/modules/portfolio/presentation/http/purchases.controller.ts`
**Depends on**: T29
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: BUY-05, BUY-08, DEV-05

**Done when**:

- [x] BUY-05 coberto por teste nomeado com o ID
- [x] BUY-08 coberto por teste nomeado com o ID
- [x] DEV-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(portfolio): expõe compras e desvios (RF-CAR-04)`

---

### T31: Rotas de exportação

**What**: `GET /tranches/:n/purchases.csv` e `.pdf` com `Content-Disposition` `lote-<n>-<AAAA-MM-DD>`.
**Where**: `apps/api/src/modules/portfolio/presentation/http/tranche-exports.controller.ts`
**Depends on**: T30
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: EXP-01, EXP-04

**Done when**:

- [x] EXP-01 coberto por teste nomeado com o ID
- [x] EXP-04 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(portfolio): baixa a lista de compras do lote (RF-EXP-02)`

---

### T32: Hooks do plano

**What**: `features/portfolio-plan/api` (queries, mutations, query-keys) e handlers MSW do plano em `src/test`.
**Where**: `apps/web/src/features/portfolio-plan/api/queries.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): consulta e cria o plano de carteira (RF-CAR-01)`

---

### T33: Menu e rotas da carteira

**What**: Item "Carteira" no menu e rotas `/carteira`, `/carteira/novo-plano`, `/carteira/lotes/:n`.
**Where**: `apps/web/src/app/router.tsx`
**Depends on**: T32
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-01

**Done when**:

- [x] WEB-01 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): acrescenta a carteira ao menu (RF-CAR-01)`

---

### T34: Termo de ciência

**What**: `AcknowledgementTerm` com os cinco pontos e as páginas do livro (`BookReference`).
**Where**: `apps/web/src/features/portfolio-plan/components/acknowledgement-term.tsx`
**Depends on**: T33
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: PLN-07

**Done when**:

- [x] PLN-07 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): mostra o termo de ciência (RF-EDU-02)`

---

### T35: Formulário do plano

**What**: `PlanForm` com React Hook Form + schema de `@mf/contracts`, padrões, texto de apoio, caixa do aceite e erros 422 nos campos; `NewPlanPage` leva a `/carteira` ao criar.
**Where**: `apps/web/src/features/portfolio-plan/components/plan-form.tsx`
**Depends on**: T34
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: PLN-01, PLN-02, PLN-08

**Done when**:

- [x] PLN-01 coberto por teste nomeado com o ID
- [x] PLN-02 coberto por teste nomeado com o ID
- [x] PLN-08 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): cria o formulário do plano (RF-CAR-01)`

---

### T36: Tabela do cronograma

**What**: `TrancheScheduleTable`: número, data, ações, capital, situação e link para o lote.
**Where**: `apps/web/src/features/portfolio-plan/components/tranche-schedule-table.tsx`
**Depends on**: T35
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SCH-10

**Done when**:

- [x] SCH-10 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): mostra o cronograma de lotes (RF-CAR-02)`

---

### T37: Tabela de posições

**What**: `ActivePositionsTable`: ticker, lote, data, quantidade, preço médio, custos e venda prevista.
**Where**: `apps/web/src/features/portfolio-plan/components/active-positions-table.tsx`
**Depends on**: T36
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: BUY-09

**Done when**:

- [x] BUY-09 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): lista as posições ativas (RF-CAR-04)`

---

### T38: Página da carteira

**What**: `PortfolioPage`: estado sem plano, termo aceito, cronograma, posições, "Desvios do plano: N", aviso de ano sem feriados e diálogo "Excluir plano".
**Where**: `apps/web/src/features/portfolio-plan/pages/portfolio-page.tsx`
**Depends on**: T37
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DEV-06, HOL-07, PLN-14

**Done when**:

- [x] DEV-06 coberto por teste nomeado com o ID
- [x] HOL-07 coberto por teste nomeado com o ID
- [x] PLN-14 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): cria a tela da carteira (RF-CAR-01)`

---

### T39: Hooks do lote

**What**: `features/tranche/api` (lote, gerar, confirmar, sugeridos, editar, não comprei, substituta, fora da lista) e handlers MSW.
**Where**: `apps/web/src/features/tranche/api/mutations.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): consulta e altera o lote (RF-CAR-03)`

---

### T40: Tabela da recomendação

**What**: `RecommendationTable`: ticker, posição, preço, pregão, quantidade, valor, total, sobra, link "Ver ranking" e aviso de quantidade 0.
**Where**: `apps/web/src/features/tranche/components/recommendation-table.tsx`
**Depends on**: T39
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: REC-06, REC-08, REC-14, WEB-06

**Done when**:

- [x] REC-06 coberto por teste nomeado com o ID
- [x] REC-08 coberto por teste nomeado com o ID
- [x] REC-14 coberto por teste nomeado com o ID
- [x] WEB-06 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): mostra a recomendação do lote (RF-CAR-03)`

---

### T41: Página do lote

**What**: `TranchePage`: gerar e gerar de novo, aviso de antecipação, exportar CSV/PDF, Skeleton e toast de erro.
**Where**: `apps/web/src/features/tranche/pages/tranche-page.tsx`
**Depends on**: T40
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: REC-12, WEB-02, WEB-05

**Done when**:

- [x] REC-12 coberto por teste nomeado com o ID
- [x] WEB-02 coberto por teste nomeado com o ID
- [x] WEB-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): cria a tela do lote (RF-CAR-03)`

---

### T42: Diálogo de compra

**What**: `PurchaseDialog` (data, quantidade, preço médio, custos; erros nos campos) e "Confirmar lote com os valores sugeridos".
**Where**: `apps/web/src/features/tranche/components/purchase-dialog.tsx`
**Depends on**: T41
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): confirma as compras do lote (RF-CAR-04)`

---

### T43: Desvios na tela do lote

**What**: "Não comprei" com o alerta da p. 110 e a substituta, "Usar substituta" e "Adicionar compra fora da recomendação".
**Where**: `apps/web/src/features/tranche/components/deviation-alert.tsx`
**Depends on**: T42
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DEV-01

**Done when**:

- [x] DEV-01 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): registra desvios na tela do lote (RF-CAR-07)`

---

### T44: Feriados em `/configuracoes`

**What**: Seção "Feriados B3": lista por ano, incluir com descrição, remover, erros 409/422 em toast.
**Where**: `apps/web/src/features/settings/components/b3-holidays-section.tsx`
**Depends on**: T43
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): edita os feriados da B3 (RF-CFG-02)`

---

### T45: E2E da carteira

**What**: `portfolio.e2e.ts`: importa as fixtures, cria o plano, gera o lote 1, confirma com os sugeridos e vê 6 posições; aviso legal nas três rotas; 360 px sem rolagem.
**Where**: `apps/e2e/tests/portfolio.e2e.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-03, WEB-04, WEB-07

**Done when**:

- [x] WEB-03 coberto por teste nomeado com o ID
- [x] WEB-04 coberto por teste nomeado com o ID
- [x] WEB-07 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int && pnpm --filter e2e test`

**Tests**: e2e
**Gate**: full

**Commit**: `test(e2e): percorre o fluxo da carteira (RF-CAR-04)`

---

### T46: Rastreabilidade

**What**: Marca RF-CAR-01 a 04, RF-CAR-07, RF-EDU-02, RF-CFG-02 e RF-EXP-02 como implementados em `07-rastreabilidade.md`, com um script que confere.
**Where**: `docs/requisitos/07-rastreabilidade.md`
**Depends on**: T45
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: design.md

**Done when**:

- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `docs(portfolio): marca os requisitos da E4a como implementados`

---

## Checks

**C1** - WHEN o usuário abre `/carteira/novo-plano` THEN o sistema SHALL mostrar os campos capital total, número de ações (padrão 30), intervalo entre lotes (padrão 2 meses, opções 2 e 3), data de início (padrão hoje), regime fiscal (padrão Brasil, opções Brasil e EUA didático), aporte adicional por reposição (padrão R$ 0,00), manter se ainda no topo (padrão ligado) e permite fracionário (padrão ligado). (PLN-01, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/components/plan-form.test.tsx -t "PLN-01"`

**C2** - The system SHALL mostrar no formulário o texto "O livro recomenda manter 20 a 30 ações (p. 102), comprando 5 a 7 a cada 2–3 meses (p. 104)". (PLN-02, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/components/plan-form.test.tsx -t "PLN-02"`

**C3** - IF o número de ações está fora de 20 a 30 THEN o sistema SHALL recusar com HTTP 422 e a mensagem "Tamanho da carteira deve estar entre 20 e 30 ações (livro p. 102)". (PLN-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-03"`

**C4** - IF o número de ações é 29 ou 30 e o intervalo é 3 meses THEN o sistema SHALL recusar com HTTP 422 e a mensagem "Com 29 ou 30 ações a cada 3 meses, o 5º lote cairia no mês 12. Use intervalo de 2 meses ou até 28 ações (livro p. 104)". (PLN-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-04"`

**C5** - IF o capital total é ≤ 0 ou o aporte adicional é < 0 THEN o sistema SHALL recusar com HTTP 422 e uma mensagem em pt-BR no campo. (PLN-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-05"`

**C6** - IF a data de início é anterior a hoje THEN o sistema SHALL recusar com HTTP 422 e a mensagem "A data de início não pode ser anterior a hoje". (PLN-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-06"`

**C7** - The system SHALL mostrar o termo de ciência com os cinco pontos de RF-EDU-02, cada um com a página do livro: (1) a estratégia pode ficar abaixo do mercado por anos (p. 68, p. 78); (2) só cerca de metade das ações escolhidas bate o mercado individualmente (p. 109); (3) bater o mercado não é o mesmo que ganhar dinheiro (nota 24); (4) o compromisso mínimo é de 3 a 5 anos (p. 111); (5) os resultados do livro são dos EUA (1988–2009) e não garantem resultados na B3. (PLN-07, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/components/acknowledgement-term.test.tsx -t "PLN-07"`

**C8** - WHILE a caixa "Li e entendi os pontos acima" está desmarcada o sistema SHALL manter o botão "Criar plano" desabilitado. (PLN-08, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/components/plan-form.test.tsx -t "PLN-08"`

**C9** - IF a API recebe um pedido de criação sem o aceite THEN o sistema SHALL recusar com HTTP 422 e não criar o plano. (PLN-09, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-09"`

**C10** - WHEN o plano é criado THEN o sistema SHALL guardar a data e a hora do aceite e mostrar em `/carteira` "Termo de ciência aceito em DD/MM/AAAA". (PLN-10, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-10"`

**C11** - IF já existe um plano THEN o sistema SHALL recusar a criação com HTTP 409 e a mensagem "Já existe um plano de carteira. Exclua-o antes de criar outro". (PLN-11, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-11"`

**C12** - WHILE o plano não tem compra confirmada, WHEN o usuário usa "Excluir plano" e confirma THEN o sistema SHALL apagar o plano com lotes, recomendações e desvios e levar a `/carteira` sem plano. (PLN-12, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-12"`

**C13** - IF o plano tem ao menos uma compra confirmada THEN o sistema SHALL esconder "Excluir plano" e a API SHALL recusar a exclusão com HTTP 409. (PLN-13, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-13"`

**C14** - WHEN não existe plano THEN `/carteira` SHALL mostrar "Nenhum plano criado" e o botão "Criar plano", que leva a `/carteira/novo-plano`. (PLN-14, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/pages/portfolio-page.test.tsx -t "PLN-14"`

**C15** - The system SHALL guardar capital total e aporte adicional como `Decimal` (`TEXT` no banco, `string` no JSON). (PLN-15, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-plan.int-spec.ts -t "PLN-15"`

**C16** - WHEN o plano é criado THEN o sistema SHALL gerar L = ceil(N / 7) lotes. (SCH-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.factory.spec.ts -t "SCH-01"`

**C17** - The system SHALL distribuir N ações nos L lotes com diferença máxima de 1 entre eles, lotes maiores primeiro, cada lote com 5 a 7 ações. (SCH-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.factory.spec.ts -t "SCH-02"`

**C18** - The system SHALL datar o lote i (i = 0..L−1) em `startDate + i × k meses`, com o dia limitado ao último dia do mês, e mover a data para o próximo dia útil da B3. (SCH-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.factory.spec.ts -t "SCH-03"`

**C19** - The system SHALL calcular o capital do lote i como `capital_total × tamanho_i / N` com `Decimal`, sem arredondar o valor guardado. (SCH-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.factory.spec.ts -t "SCH-04"`

**C20** - WHEN o plano tem N = 30, k = 2, capital R$ 100.000 e início 04/01/2027 THEN o sistema SHALL gerar 5 lotes de 6 ações e R$ 20.000,00 em 04/01/2027, 04/03/2027, 04/05/2027, 05/07/2027 e 06/09/2027. (SCH-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.factory.spec.ts -t "SCH-05"`

**C21** - WHEN o plano tem N = 28 e k = 3 THEN o sistema SHALL gerar 4 lotes de 7 ações, cada um com 25% do capital, nos meses 0, 3, 6 e 9. (SCH-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.factory.spec.ts -t "SCH-06"`

**C22** - WHEN N = 20 e k = 2 THEN o sistema SHALL gerar os tamanhos 7, 7, 6; WHEN N = 22 THEN 6, 6, 5, 5; WHEN N = 25 THEN 7, 6, 6, 6. (SCH-07, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.factory.spec.ts -t "SCH-07"`

**C23** - WHEN o início é 30/12/2026 e k = 2 THEN o sistema SHALL datar o lote 1 em 30/12/2026 e o lote 2 em 01/03/2027 (30/02 vira 28/02/2027, domingo, e passa para segunda). (SCH-08, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-schedule.factory.spec.ts -t "SCH-08"`

**C24** - WHEN `startDate + i × k meses` cai em sábado, domingo ou feriado cadastrado THEN o sistema SHALL usar o próximo dia que não é nenhum deles. (SCH-09, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/value-objects/business-day-calendar.vo.spec.ts -t "SCH-09"`

**C25** - WHEN o usuário abre `/carteira` THEN o sistema SHALL mostrar cada lote com número, data prevista (DD/MM/AAAA), número de ações, capital (R$) e situação ("Pendente", "Recomendado", "Comprado"). (SCH-10, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/components/tranche-schedule-table.test.tsx -t "SCH-10"`

**C26** - The system SHALL vir com os feriados da B3 de 2026 e 2027 listados nas Assumptions. (HOL-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/b3-holidays.int-spec.ts -t "HOL-01"`

**C27** - WHEN o usuário inclui uma data com descrição na seção "Feriados B3" de `/configuracoes` THEN o sistema SHALL guardá-la e mostrá-la na lista do ano, em ordem de data. (HOL-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/b3-holidays.int-spec.ts -t "HOL-02"`

**C28** - WHEN o usuário remove um feriado THEN o sistema SHALL apagá-lo da lista. (HOL-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/b3-holidays.int-spec.ts -t "HOL-03"`

**C29** - IF a data incluída já é feriado THEN o sistema SHALL recusar com HTTP 409 e a mensagem "DD/MM/AAAA já é feriado". (HOL-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/b3-holidays.int-spec.ts -t "HOL-04"`

**C30** - IF a data incluída é sábado ou domingo THEN o sistema SHALL recusar com HTTP 422 e a mensagem "DD/MM/AAAA é fim de semana; não precisa ser cadastrado". (HOL-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/b3-holidays.int-spec.ts -t "HOL-05"`

**C31** - WHEN um feriado é incluído ou removido THEN o sistema SHALL recalcular a data dos lotes sem recomendação e manter a dos demais. (HOL-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/application/queries/get-portfolio-plan/get-portfolio-plan.handler.spec.ts -t "HOL-06"`

**C32** - IF um lote cai num ano sem nenhum feriado cadastrado THEN `/carteira` SHALL mostrar "Feriados de AAAA não cadastrados: as datas pulam só fins de semana" com link para `/configuracoes`. (HOL-07, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/pages/portfolio-page.test.tsx -t "HOL-07"`

**C33** - WHEN o usuário usa "Gerar recomendação" no próximo lote pendente THEN o sistema SHALL calcular o ranking no último pregão ≤ min(hoje, data do lote), reaproveitando o snapshot de mesmo hash, e guardar a recomendação vinculada ao id desse snapshot. (REC-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/application/use-cases/generate-tranche-recommendation/generate-tranche-recommendation.use-case.spec.ts -t "REC-01"`

**C34** - The system SHALL percorrer o ranking por posição final e pular a empresa que já está entre as posições ativas, que tem `ebit_negativo`, que não tem preço, ou que tem `resultado_recente` quando `blockRecentResults` está ligado, até completar o tamanho do lote. (REC-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-selection.policy.spec.ts -t "REC-02"`

**C35** - WHERE `allowFractionalShares` está ligado the system SHALL sugerir para cada ação `quantidade = floor((capital_do_lote / tamanho) / preço)`. (REC-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/equal-weight-quantity.sizer.spec.ts -t "REC-03"`

**C36** - WHERE `allowFractionalShares` está desligado the system SHALL sugerir `quantidade = floor((capital_do_lote / tamanho) / (preço × 100)) × 100`. (REC-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/equal-weight-quantity.sizer.spec.ts -t "REC-04"`

**C37** - The system SHALL calcular `valor = quantidade × preço` por ação e `sobra = capital_do_lote − Σ valor` com `Decimal`. (REC-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/equal-weight-quantity.sizer.spec.ts -t "REC-05"`

**C38** - WHEN a recomendação é mostrada THEN o sistema SHALL exibir, por ação, ticker, posição no ranking, preço de referência, data do pregão do preço, quantidade e valor, e, no lote, o capital, o total e a sobra de caixa. (REC-06, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/tranche/components/recommendation-table.test.tsx -t "REC-06"`

**C39** - WHEN o lote tem capital R$ 20.000,00, 6 ações e uma delas custa R$ 46,16 THEN o sistema SHALL sugerir 72 ações e R$ 3.323,52 para ela; com fracionário desligado e preço R$ 10,00, 300 ações. (REC-07, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/equal-weight-quantity.sizer.spec.ts -t "REC-07"`

**C40** - The system SHALL mostrar a data-base do snapshot usado com o link "Ver ranking", que abre `/ranking?snapshot=<id>`. (REC-08, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/tranche/components/recommendation-table.test.tsx -t "REC-08"`

**C41** - IF o ranking tem menos empresas aptas que o tamanho do lote THEN o sistema SHALL recomendar todas as aptas e mostrar "Só N empresas aptas no ranking; o lote fica com N ações". (REC-09, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/services/tranche-selection.policy.spec.ts -t "REC-09"`

**C42** - IF a base não tem nenhum pregão ≤ a data de cálculo THEN o sistema SHALL recusar com HTTP 422 e a mensagem "Importe as cotações da B3 antes de gerar a recomendação". (REC-10, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-tranches.int-spec.ts -t "REC-10"`

**C43** - IF o lote pedido não é o próximo lote pendente THEN o sistema SHALL recusar com HTTP 409 e a mensagem "Gere primeiro o lote N". (REC-11, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-tranches.int-spec.ts -t "REC-11"`

**C44** - WHILE hoje é anterior à data prevista do lote, WHEN a recomendação é gerada THEN o sistema SHALL mostrar "O lote N está previsto para DD/MM/AAAA (livro p. 104)". (REC-12, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/tranche/pages/tranche-page.test.tsx -t "REC-12"`

**C45** - WHILE nenhuma compra do lote foi confirmada nem marcada "Não comprei", WHEN o usuário usa "Gerar novamente" THEN o sistema SHALL substituir a recomendação por uma nova (REC-01). (REC-13, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate.spec.ts -t "REC-13"`

**C46** - IF uma ação recomendada tem quantidade sugerida 0 THEN o sistema SHALL mostrar "Capital por ação menor que o preço do lote padrão" na linha dela. (REC-14, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/tranche/components/recommendation-table.test.tsx -t "REC-14"`

**C47** - The system SHALL nunca recomendar empresa com `ebit_negativo` nem empresa já presente entre as posições ativas. (REC-15, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate.spec.ts -t "REC-15"`

**C48** - WHEN o usuário confirma uma ação recomendada com data, quantidade, preço médio e custos THEN o sistema SHALL criar a posição ativa com esses valores. (BUY-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate.spec.ts -t "BUY-01"`

**C49** - WHEN uma posição ativa é criada THEN o sistema SHALL definir a data de venda prevista como data da compra + 12 meses, movida para o próximo dia útil da B3. (BUY-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate.spec.ts -t "BUY-02"`

**C50** - WHEN o usuário usa "Confirmar lote com os valores sugeridos" THEN o sistema SHALL confirmar todas as ações ainda abertas do lote com data hoje, quantidade sugerida, preço de referência e custos R$ 0,00. (BUY-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/application/use-cases/confirm-tranche-as-suggested/confirm-tranche-as-suggested.use-case.spec.ts -t "BUY-03"`

**C51** - WHEN o usuário edita uma compra confirmada THEN o sistema SHALL guardar os novos valores e recalcular a data de venda prevista. (BUY-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate.spec.ts -t "BUY-04"`

**C52** - IF a quantidade não é inteira e > 0, o preço não é > 0, os custos são < 0, ou a data está fora do intervalo entre o início do plano e hoje THEN o sistema SHALL recusar com HTTP 422 e uma mensagem em pt-BR no campo. (BUY-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-purchases.int-spec.ts -t "BUY-05"`

**C53** - The system SHALL incluir na carteira ativa só as compras confirmadas; recomendação sem confirmação não é posição. (BUY-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate.spec.ts -t "BUY-06"`

**C54** - WHEN todas as ações do lote estão confirmadas ou marcadas "Não comprei" THEN o sistema SHALL mudar a situação do lote para "Comprado". (BUY-07, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate.spec.ts -t "BUY-07"`

**C55** - IF a empresa já está entre as posições ativas THEN o sistema SHALL recusar a compra com HTTP 409 e a mensagem "<TICKER> já está na carteira". (BUY-08, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-purchases.int-spec.ts -t "BUY-08"`

**C56** - WHEN o usuário abre `/carteira` THEN o sistema SHALL listar as posições ativas com ticker, lote, data da compra, quantidade, preço médio, custos e data de venda prevista. (BUY-09, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/components/active-positions-table.test.tsx -t "BUY-09"`

**C57** - WHEN uma compra é confirmada THEN o sistema SHALL publicar o evento `portfolio.purchase-confirmed` com plano, posição, ticker, data da compra e data de venda prevista, depois do commit. (BUY-10, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/application/use-cases/confirm-purchase/confirm-purchase.use-case.spec.ts -t "BUY-10"`

**C58** - WHEN o usuário marca uma ação recomendada como "Não comprei" THEN o sistema SHALL registrar um desvio do tipo pulada e mostrar o alerta "O livro desaconselha escolher a dedo entre as ações da lista: a maioria parece desfavorecida no momento da compra, e é isso que cria a oportunidade (p. 109–110)." (DEV-01, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/tranche/pages/tranche-page.test.tsx -t "DEV-01"`

**C59** - WHEN o usuário marca "Não comprei" THEN o sistema SHALL oferecer como substituta a próxima empresa do ranking do lote pelas regras de REC-02, fora as já recomendadas no lote, com quantidade calculada como em REC-03/REC-04. (DEV-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate.spec.ts -t "DEV-02"`

**C60** - WHEN o usuário usa "Usar substituta" THEN o sistema SHALL acrescentá-la à recomendação do lote, aberta para confirmação. (DEV-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate.spec.ts -t "DEV-03"`

**C61** - WHEN o usuário usa "Adicionar compra fora da recomendação" e confirma um ticker do snapshot do lote THEN o sistema SHALL criar a posição, registrar um desvio do tipo fora da lista e mostrar o alerta de DEV-01. (DEV-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate.spec.ts -t "DEV-04"`

**C62** - IF o ticker de uma compra fora da recomendação não está no snapshot do lote THEN o sistema SHALL recusar com HTTP 422 e a mensagem "<TICKER> não está no ranking deste lote". (DEV-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-purchases.int-spec.ts -t "DEV-05"`

**C63** - WHEN o usuário abre `/carteira` THEN o sistema SHALL mostrar "Desvios do plano: N", com N = número de desvios registrados. (DEV-06, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/portfolio-plan/pages/portfolio-page.test.tsx -t "DEV-06"`
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/domain/model/portfolio-plan.aggregate.spec.ts -t "DEV-06"`

**C64** - WHEN um desvio é registrado THEN o sistema SHALL publicar o evento `portfolio.deviation-registered` depois do commit. (DEV-07, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/application/use-cases/mark-not-bought/mark-not-bought.use-case.spec.ts -t "DEV-07"`

**C65** - WHEN o usuário usa "Exportar CSV" na recomendação THEN o sistema SHALL baixar `lote-<n>-<AAAA-MM-DD>.csv` com uma linha por ação: ticker, quantidade, preço de referência e valor. (EXP-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-exports.int-spec.ts -t "EXP-01"`

**C66** - The system SHALL escrever o CSV em UTF-8 com BOM, separador `;`, decimal com vírgula, datas DD/MM/AAAA e o aviso de RNF-LEG-01 na primeira linha. (EXP-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/infrastructure/exporters/csv-tranche-purchases.exporter.spec.ts -t "EXP-02"`

**C67** - WHEN o usuário usa "Exportar PDF" THEN o sistema SHALL baixar `lote-<n>-<AAAA-MM-DD>.pdf` com número e data do lote, data do pregão de referência, a tabela ticker, quantidade, preço de referência e valor, o total, a sobra e o aviso de RNF-LEG-01. (EXP-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/portfolio/infrastructure/exporters/pdf-tranche-purchases.exporter.spec.ts -t "EXP-03"`

**C68** - IF o lote não tem recomendação THEN o sistema SHALL responder HTTP 404 às exportações. (EXP-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/portfolio-exports.int-spec.ts -t "EXP-04"`

**C69** - The system SHALL mostrar "Carteira" no menu lateral, levando a `/carteira`. (WEB-01, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/app/layouts/app-shell.test.tsx -t "WEB-01"`

**C70** - WHEN o usuário abre um lote pendente em `/carteira` THEN o sistema SHALL abrir `/carteira/lotes/:n`, onde gerar a recomendação, exportar e confirmar acontecem na mesma tela. (WEB-02, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/tranche/pages/tranche-page.test.tsx -t "WEB-02"`

**C71** - The system SHALL mostrar o aviso de RNF-LEG-01 em `/carteira`, `/carteira/novo-plano` e `/carteira/lotes/:n`. (WEB-03, AC 1)
Proof: `cd apps/e2e && pnpm exec playwright test tests/portfolio.e2e.ts -g "WEB-03"`

**C72** - The system SHALL mostrar `/carteira` e `/carteira/lotes/:n` a 360 px sem rolagem horizontal da página; tabelas largas rolam dentro do próprio contêiner. (WEB-04, AC 1)
Proof: `cd apps/e2e && pnpm exec playwright test tests/portfolio.e2e.ts -g "WEB-04"`

**C73** - WHILE os dados carregam the system SHALL mostrar Skeleton; IF a API falha THEN o sistema SHALL mostrar o `detail` do Problem Details num toast. (WEB-05, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/tranche/pages/tranche-page.test.tsx -t "WEB-05"`

**C74** - The system SHALL formatar valores em R$ `1.234,56`, datas DD/MM/AAAA e quantidades com separador de milhar. (WEB-06, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/tranche/components/recommendation-table.test.tsx -t "WEB-06"`

**C75** - WHEN o usuário percorre criar plano → gerar recomendação do lote 1 → confirmar com os valores sugeridos THEN o teste E2E SHALL ver 6 posições ativas em `/carteira`. (WEB-07, AC 1)
Proof: `cd apps/e2e && pnpm exec playwright test tests/portfolio.e2e.ts -g "WEB-07"`

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** Execução por lotes de subagentes, proposta na pergunta de aprovação ("Reply \"approved\" ... start building with sub-agents") - user: "approved"
**Dispatched:** Lote 1 (Phase 1, T1-T7) sent at HEAD 7413cb6; returned, HEAD fc7eec0; Lote 2 (Phases 2-3, T8-T16) sent at HEAD fc7eec0; returned, HEAD d81f747; Lote 3 (Phase 4, T17-T21) sent at HEAD 05a0183; returned, HEAD fbad054; Lote 4 (Phase 5, T22-T26) sent at HEAD 0c4d501; returned, HEAD 2aeabff; Lote 5 (Phase 6, T27-T31) sent at HEAD 5fa106a; stopped by usage limit after T30, resumed; returned, HEAD d70a997; Lote 6 (Phase 7, T32-T38) sent at HEAD f4f91c6; returned, HEAD d68eeb9; Lote 7 (Phases 8-9, T39-T46) sent at HEAD 10089be; returned, HEAD 4af163d; Verifier sent at HEAD f31abfa; returned FAIL (4 findings, 3 of 5 mutations survived); fix worker sent at HEAD ff780a1
**Walked:** 2026-11-16, HEAD f31abfa, API em cópia de `data/app.db` (scratchpad, `DATABASE_URL`), Playwright 1280×900 e 360×800. Plano: Início → "Carteira" → "Nenhum plano criado" → "Criar plano" → capital 100000, padrões, "Criar plano" desabilitado até marcar o termo → `/carteira` com termo aceito em 16/11/2026 e 5 lotes (16/11/2026, 18/01/2027, 16/03/2027, 17/05/2027, 16/07/2027). Lote: "Lote 1" → "Gerar recomendação" (2,9 s) → snapshot 13/11/2026, TEND3, VBBR3, CEAB3, MDNE3, TGMA3, POMO4 (posições 1, 8, 9, 10, 16, 17), sobra R$ 50,35; CSV e PDF `lote-1-2026-11-13`. Desvio: "Não comprei" em TEND3 → alerta da p. 110 e substituta PGMN3 (posição 21) → "Usar substituta" → "Confirmar lote com os valores sugeridos" → `/carteira` com 6 posições, venda prevista 16/11/2027, "Desvios do plano: 1". `/carteira/lotes/2` mostra o aviso de antecipação. 360 px: `scrollWidth` 360 em `/carteira` e `/carteira/lotes/1`. `/configuracoes` mostra "Feriados B3". Sem erros de página. Visto: a coluna "Ações" da recomendação rola dentro da tabela a 1280 px

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7 → Phase 8 → Phase 9

Phase 1:  T1 → T2 → T3 → T4 → T5 → T6 → T7
Phase 2:  T8 → T9 → T10 → T11 → T12
Phase 3:  T13 → T14 → T15 → T16
Phase 4:  T17 → T18 → T19 → T20 → T21
Phase 5:  T22 → T23 → T24 → T25 → T26
Phase 6:  T27 → T28 → T29 → T30 → T31
Phase 7:  T32 → T33 → T34 → T35 → T36 → T37 → T38
Phase 8:  T39 → T40 → T41 → T42 → T43 → T44
Phase 9:  T45 → T46
```

Execution is strictly sequential - there is no intra-phase parallelism.
