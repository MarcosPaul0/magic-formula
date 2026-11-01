# E2 — Universo e indicadores Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/e2-universo-indicadores/design.md`
**Status**: Approved
**Approved**: 2026-10-31 - user: "aprovado com subagents"
**Mutations**: 5
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm depcruise`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `AGENTS.md`, `.claude/rules/testing.md`, `.claude/rules/patterns.md`, `apps/api/vitest.config.ts`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| Domínio de `market-data` e `screening` | unit | ≥ 90% de linhas e branches; 1:1 com os critérios; sem mocks | `apps/api/src/modules/*/domain/**/*.spec.ts` | `pnpm --filter api test` |
| Aplicação e ACL | unit | Fakes na aplicação; ACL com casos reais | `apps/api/src/modules/*/{application,infrastructure}/**/*.spec.ts` | `pnpm --filter api test` |
| `@mf/contracts` | unit | Aceita o válido e rejeita o inválido | `packages/contracts/src/**/*.spec.ts` | `pnpm --filter @mf/contracts test` |
| Persistência e HTTP | integration | Feliz, borda e erro; SQLite temporário | `apps/api/test/integration/*.int-spec.ts` | `pnpm --filter api test:int` |
| Web | unit | Cada estado e cada controle; MSW | `apps/web/src/**/*.test.tsx` | `pnpm --filter web test` |
| Fluxo do universo | e2e | Caminho crítico | `apps/e2e/tests/*.e2e.ts` | `pnpm --filter e2e test` |
| Documentação, prova manual e configuração | none | Gate de build | - | build gate only |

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

### Phase 1: Fatos de `market-data`

```
T1 → T2 → T3 → T4 → T5
```

### Phase 2: Leitura e facade

```
T6 → T7 → T8
```

### Phase 3: Fórmulas de `screening`

```
T9 → T10 → T11 → T12 → T13 → T14 → T15
```

### Phase 4: Filtros

```
T16 → T17 → T18 → T19
```

### Phase 5: Aplicação e API

```
T20 → T21 → T22 → T23 → T24 → T25 → T26
```

### Phase 6: Web

```
T27 → T28 → T29 → T30 → T31 → T32 → T33
```

### Phase 7: Prova e documentos

```
T38 → T39 → T40 → T41 → T34 → T35 → T36 → T37
```

---

## Task Breakdown

### T1: Calculadora do EBIT LTM

**What**: `TrailingTwelveMonthsCalculator` com os 4 casos e a recorrência ao ITR do ano anterior.
**Where**: `apps/api/src/modules/market-data/domain/services/trailing-twelve-months.calculator.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: IND-01, IND-02, IND-03, IND-04, IND-05

**Done when**:

- [x] IND-01 coberto por teste nomeado com o ID
- [x] IND-02 coberto por teste nomeado com o ID
- [x] IND-03 coberto por teste nomeado com o ID
- [x] IND-04 coberto por teste nomeado com o ID
- [x] IND-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): calcula o EBIT dos últimos 12 meses (RF-IND-01)`

---

### T2: Seletor da demonstração vigente

**What**: `CurrentStatementSelector` com point-in-time, versão vazia (AD-006) e escopo.
**Where**: `apps/api/src/modules/market-data/domain/services/current-statement.selector.ts`
**Depends on**: T1
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: PIT-01, PIT-02, PIT-03, PIT-06

**Done when**:

- [x] PIT-01 coberto por teste nomeado com o ID
- [x] PIT-02 coberto por teste nomeado com o ID
- [x] PIT-03 coberto por teste nomeado com o ID
- [x] PIT-06 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): seleciona a demonstração vigente na data-base (RNF-PRE-03)`

---

### T3: Correção e complemento de tickers

**What**: `TickerCompletionPolicy` que recebe a tabela por parâmetro.
**Where**: `apps/api/src/modules/market-data/domain/policies/ticker-completion.policy.ts`
**Depends on**: T2
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: TKR-02, TKR-03, TKR-04

**Done when**:

- [x] TKR-02 coberto por teste nomeado com o ID
- [x] TKR-03 coberto por teste nomeado com o ID
- [x] TKR-04 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): completa tickers pelo prefixo do COTAHIST (AD-007)`

---

### T4: Tabela de correções do FCA

**What**: Tabela CNPJ → código do emissor com os 6 casos.
**Where**: `apps/api/src/modules/market-data/infrastructure/gateways/cvm/fca-ticker-corrections.ts`
**Depends on**: T3
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: TKR-01

**Done when**:

- [x] TKR-01 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): adiciona as correções de tickers do FCA (AD-007)`

---

### T5: Translator de contas

**What**: `cvm-statement-figures.translator.ts`: conta → nome, somando só folhas de arrendamento.
**Where**: `apps/api/src/modules/market-data/infrastructure/gateways/cvm/cvm-statement-figures.translator.ts`
**Depends on**: T4
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: IND-14

**Done when**:

- [x] IND-14 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): traduz contas CVM em fatos nomeados`

---

### T6: Consulta de fundamentos

**What**: Port `FundamentalsReader`, fake e `GetFundamentalsAsOfHandler`.
**Where**: `apps/api/src/modules/market-data/application/queries/get-fundamentals-as-of/get-fundamentals-as-of.handler.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: PIT-05

**Done when**:

- [x] PIT-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): monta os fundamentos point-in-time`

---

### T7: Reader Prisma

**What**: `PrismaFundamentalsReader` em lote, até `asOf`, sem gravar nada.
**Where**: `apps/api/src/modules/market-data/infrastructure/persistence/prisma-fundamentals.reader.ts`
**Depends on**: T6
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: PIT-04, TKR-05

**Done when**:

- [x] PIT-04 coberto por teste nomeado com o ID
- [x] TKR-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): lê os fundamentos até a data-base`

---

### T8: Facade

**What**: `MarketDataFacade`, tipos públicos e export em `index.ts`.
**Where**: `apps/api/src/modules/market-data/index.ts`
**Depends on**: T7
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: API-09

**Done when**:

- [x] Entregável pronto e exercitado pelo gate
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): expõe a facade de fundamentos`

---

### T9: Parâmetros de triagem

**What**: VO `ScreeningParameters` com padrões, faixas e referências.
**Where**: `apps/api/src/modules/screening/domain/value-objects/screening-parameters.vo.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: CFG-01, CFG-02, CFG-03, CFG-10

**Done when**:

- [x] CFG-01 coberto por teste nomeado com o ID
- [x] CFG-02 coberto por teste nomeado com o ID
- [x] CFG-03 coberto por teste nomeado com o ID
- [x] CFG-10 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): define os parâmetros de triagem (RF-CFG-01)`

---

### T10: Calculadora de ROC

**What**: CGL, capital tangível e ROC.
**Where**: `apps/api/src/modules/screening/domain/services/return-on-capital.calculator.ts`
**Depends on**: T9
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: IND-06, IND-07, IND-08

**Done when**:

- [x] IND-06 coberto por teste nomeado com o ID
- [x] IND-07 coberto por teste nomeado com o ID
- [x] IND-08 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): calcula o retorno sobre o capital (RF-IND-02)`

---

### T11: Calculadora de EY

**What**: Dívida líquida, EV e EY.
**Where**: `apps/api/src/modules/screening/domain/services/earnings-yield.calculator.ts`
**Depends on**: T10
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: IND-13, IND-15, IND-16

**Done when**:

- [x] IND-13 coberto por teste nomeado com o ID
- [x] IND-15 coberto por teste nomeado com o ID
- [x] IND-16 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): calcula o rendimento de resultado (RF-IND-04)`

---

### T12: Inferência de escala

**What**: `ShareScalePolicy` (AD-005).
**Where**: `apps/api/src/modules/screening/domain/policies/share-scale.policy.ts`
**Depends on**: T11
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: IND-11, IND-12

**Done when**:

- [x] IND-11 coberto por teste nomeado com o ID
- [x] IND-12 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): infere a escala das ações (AD-005)`

---

### T13: Calculadora de valor de mercado

**What**: `MarketCapCalculator` por classe.
**Where**: `apps/api/src/modules/screening/domain/services/market-cap.calculator.ts`
**Depends on**: T12
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: IND-09, IND-10, IND-17

**Done when**:

- [x] IND-09 coberto por teste nomeado com o ID
- [x] IND-10 coberto por teste nomeado com o ID
- [x] IND-17 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): calcula o valor de mercado (RF-IND-03)`

---

### T14: Liquidez

**What**: `LiquidityCalculator` e ticker representativo.
**Where**: `apps/api/src/modules/screening/domain/services/liquidity.calculator.ts`
**Depends on**: T13
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UNI-11, UNI-17

**Done when**:

- [x] UNI-11 coberto por teste nomeado com o ID
- [x] UNI-17 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): calcula a liquidez e o ticker representativo`

---

### T15: Exclusão setorial

**What**: `SectorExclusionPolicy` B3 × CVM.
**Where**: `apps/api/src/modules/screening/domain/policies/sector-exclusion.policy.ts`
**Depends on**: T14
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UNI-06, UNI-07, UNI-08, UNI-20

**Done when**:

- [x] UNI-06 coberto por teste nomeado com o ID
- [x] UNI-07 coberto por teste nomeado com o ID
- [x] UNI-08 coberto por teste nomeado com o ID
- [x] UNI-20 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): aplica a exclusão setorial (RF-UNI-02)`

---

### T16: Especificações U1–U5

**What**: Especificações de cadastro, ticker, BDR, setor e idade.
**Where**: `apps/api/src/modules/screening/domain/services/universe-filter/registry-eligibility.specification.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UNI-03, UNI-04, UNI-05, UNI-09

**Done when**:

- [x] UNI-03 coberto por teste nomeado com o ID
- [x] UNI-04 coberto por teste nomeado com o ID
- [x] UNI-05 coberto por teste nomeado com o ID
- [x] UNI-09 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): adiciona os filtros U1 a U5`

---

### T17: Especificações U6–U10

**What**: Especificações de dados, liquidez, tamanho, recuperação e indicadores.
**Where**: `apps/api/src/modules/screening/domain/services/universe-filter/financial-eligibility.specification.ts`
**Depends on**: T16
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UNI-10, UNI-12, UNI-13, UNI-14, UNI-15, UNI-16

**Done when**:

- [x] UNI-10 coberto por teste nomeado com o ID
- [x] UNI-12 coberto por teste nomeado com o ID
- [x] UNI-13 coberto por teste nomeado com o ID
- [x] UNI-14 coberto por teste nomeado com o ID
- [x] UNI-15 coberto por teste nomeado com o ID
- [x] UNI-16 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): adiciona os filtros U6 a U10`

---

### T18: Fábrica de candidatos

**What**: `UniverseCandidateFactory`: fatos + parâmetros → candidato com indicadores.
**Where**: `apps/api/src/modules/screening/domain/services/universe-candidate.factory.ts`
**Depends on**: T17
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UNI-18, UNI-19

**Done when**:

- [x] UNI-18 coberto por teste nomeado com o ID
- [x] UNI-19 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): monta os candidatos do universo`

---

### T19: Filtro do universo

**What**: `UniverseFilter` com a ordem, o primeiro motivo e os valores.
**Where**: `apps/api/src/modules/screening/domain/services/universe-filter/universe.filter.ts`
**Depends on**: T18
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UNI-01, UNI-02, UNI-21

**Done when**:

- [x] UNI-01 coberto por teste nomeado com o ID
- [x] UNI-02 coberto por teste nomeado com o ID
- [x] UNI-21 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): separa elegíveis e excluídas (RF-UNI-01)`

---

### T20: Consulta do universo

**What**: Ports `FundamentalsProvider`, `ScreeningLogger` e `GetUniverseHandler`.
**Where**: `apps/api/src/modules/screening/application/queries/get-universe/get-universe.handler.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: PIT-07, API-10

**Done when**:

- [x] PIT-07 coberto por teste nomeado com o ID
- [x] API-10 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): consulta o universo na data-base`

---

### T21: Casos de uso de parâmetros

**What**: Leitura, salvamento e restauração.
**Where**: `apps/api/src/modules/screening/application/use-cases/save-screening-parameters/save-screening-parameters.use-case.ts`
**Depends on**: T20
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: CFG-04

**Done when**:

- [x] CFG-04 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): salva e restaura os parâmetros`

---

### T22: Persistência dos parâmetros

**What**: Schema, migration, mapper e repositório.
**Where**: `apps/api/prisma/schema/screening.prisma`
**Depends on**: T21
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: CFG-01

**Done when**:

- [x] Entregável pronto e exercitado pelo gate
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(screening): persiste os parâmetros de triagem`

---

### T23: Adapter de fundamentos

**What**: `MarketDataFundamentalsAdapter`, sobre a facade.
**Where**: `apps/api/src/modules/screening/infrastructure/adapters/market-data-fundamentals.adapter.ts`
**Depends on**: T22
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: API-09

**Done when**:

- [x] API-09 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(screening): consome os fundamentos pela facade`

---

### T24: Contratos

**What**: DTOs do universo e dos parâmetros.
**Where**: `packages/contracts/src/screening/universe.dto.ts`
**Depends on**: T23
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: API-01

**Done when**:

- [x] Entregável pronto e exercitado pelo gate
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(contracts): adiciona os contratos de triagem`

---

### T25: Endpoint do universo

**What**: Controller, presenter, módulo e import no `AppModule`.
**Where**: `apps/api/src/modules/screening/presentation/http/universe.controller.ts`
**Depends on**: T24
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: API-01, API-02, API-03, API-04, API-05

**Done when**:

- [x] API-01 coberto por teste nomeado com o ID
- [x] API-02 coberto por teste nomeado com o ID
- [x] API-03 coberto por teste nomeado com o ID
- [x] API-04 coberto por teste nomeado com o ID
- [x] API-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(screening): expõe o universo na API (RF-UNI-04)`

---

### T26: Endpoints de parâmetros

**What**: Leitura, gravação e restauração.
**Where**: `apps/api/src/modules/screening/presentation/http/screening-parameters.controller.ts`
**Depends on**: T25
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: API-06, API-07, API-08

**Done when**:

- [x] API-06 coberto por teste nomeado com o ID
- [x] API-07 coberto por teste nomeado com o ID
- [x] API-08 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(screening): expõe os parâmetros na API (RF-CFG-01)`

---

### T27: Componentes e dependências web

**What**: shadcn `select`, `switch`, `label` e `form`; `react-hook-form` e `@hookform/resolvers`.
**Where**: `apps/web/package.json`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-11

**Done when**:

- [x] Entregável pronto e exercitado pelo gate
- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `chore(web): adiciona os componentes de formulário`

---

### T28: Página do universo

**What**: `UniversePage`, hooks e estados, com a data-base.
**Where**: `apps/web/src/features/ranking/pages/universe-page.tsx`
**Depends on**: T27
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-01, WEB-03, WEB-06, WEB-07, WEB-08

**Done when**:

- [x] WEB-01 coberto por teste nomeado com o ID
- [x] WEB-03 coberto por teste nomeado com o ID
- [x] WEB-06 coberto por teste nomeado com o ID
- [x] WEB-07 coberto por teste nomeado com o ID
- [x] WEB-08 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): adiciona a página do universo`

---

### T29: Tabela de elegíveis

**What**: `EligibleCompaniesTable` com marcações e tooltip.
**Where**: `apps/web/src/features/ranking/components/eligible-companies-table.tsx`
**Depends on**: T28
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-02, WEB-05

**Done when**:

- [x] WEB-02 coberto por teste nomeado com o ID
- [x] WEB-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): lista as empresas elegíveis`

---

### T30: Tabela de excluídas

**What**: `ExcludedCompaniesTable` com filtro e paginação.
**Where**: `apps/web/src/features/ranking/components/excluded-companies-table.tsx`
**Depends on**: T29
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-04, WEB-09

**Done when**:

- [x] WEB-04 coberto por teste nomeado com o ID
- [x] WEB-09 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): lista as excluídas com filtro por motivo (RF-UNI-04)`

---

### T31: Tela de parâmetros

**What**: `SettingsPage` e `ScreeningParametersForm`.
**Where**: `apps/web/src/features/settings/components/screening-parameters-form.tsx`
**Depends on**: T30
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: CFG-05, CFG-06, CFG-07, CFG-08, CFG-09, WEB-11

**Done when**:

- [x] CFG-05 coberto por teste nomeado com o ID
- [x] CFG-06 coberto por teste nomeado com o ID
- [x] CFG-07 coberto por teste nomeado com o ID
- [x] CFG-08 coberto por teste nomeado com o ID
- [x] CFG-09 coberto por teste nomeado com o ID
- [x] WEB-11 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): adiciona a tela de configurações (RF-CFG-01)`

---

### T32: Rotas e menu

**What**: Rotas, itens de menu e aviso legal nas telas.
**Where**: `apps/web/src/app/router.tsx`
**Depends on**: T31
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-10, WEB-13

**Done when**:

- [x] WEB-10 coberto por teste nomeado com o ID
- [x] WEB-13 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): adiciona as rotas de universo e configurações`

---

### T33: Fluxo E2E

**What**: Abre, filtra, muda parâmetro e mede a largura.
**Where**: `apps/e2e/tests/universe.e2e.ts`
**Depends on**: T32
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-12

**Done when**:

- [x] WEB-12 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int && pnpm --filter e2e test`

**Tests**: e2e
**Gate**: full

**Commit**: `test(e2e): cobre o fluxo do universo`

---

### T38: Cadastro com outros mercados

**What**: Parser e tabela guardam as empresas ATIVO de outros mercados, com a coluna `market` e migration.
**Where**: `apps/api/src/modules/market-data/infrastructure/gateways/cvm/cvm-company.parser.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UNI-22

**Done when**:

- [x] UNI-22 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): guarda empresas ativas de outros mercados (AD-009)`

---

### T39: U1 com prova do FCA

**What**: Facade expõe o mercado, U1 aceita o FCA, a lista omite quem não é listado, e correções de `OBTC` e `MLAS`.
**Where**: `apps/api/src/modules/screening/domain/services/universe-filter/registry-eligibility.specification.ts`
**Depends on**: T38
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UNI-23, UNI-24, TKR-06

**Done when**:

- [x] UNI-23 coberto por teste nomeado com o ID
- [x] UNI-24 coberto por teste nomeado com o ID
- [x] TKR-06 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(screening): aceita o FCA como prova de listagem em U1 (AD-009)`

---

### T40: Salto na quantidade de ações

**What**: Facade traz o total da demonstração anterior, e o domínio marca `quantidade_acoes_suspeita`.
**Where**: `apps/api/src/modules/screening/domain/policies/share-count-jump.policy.ts`
**Depends on**: T39
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: IND-18

**Done when**:

- [x] IND-18 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(screening): marca salto na quantidade de ações (AD-010)`

---

### T41: Marcação na tela

**What**: Badge "Quantidade de ações suspeita" na lista de elegíveis.
**Where**: `apps/web/src/features/ranking/components/eligible-companies-table.tsx`
**Depends on**: T40
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: WEB-14

**Done when**:

- [x] WEB-14 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): mostra a marcação de quantidade de ações suspeita`

---

### T34: Prova com dados reais

**What**: Script `real-universe-proof.ts` sobre cópia da base e `real-proof.md`.
**Where**: `apps/api/scripts/real-universe-proof.ts`
**Depends on**: T41
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: CHK-01, CHK-02, CHK-03

**Done when**:

- [x] CHK-01 coberto por teste nomeado com o ID
- [x] CHK-02 coberto por teste nomeado com o ID
- [x] CHK-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `test(screening): registra a prova com dados reais`

---

### T35: Cobertura

**What**: `@vitest/coverage-v8` e limite de 90% no domínio.
**Where**: `apps/api/vitest.config.ts`
**Depends on**: T34
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DOC-03

**Done when**:

- [x] DOC-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `test(api): mede a cobertura do domínio (RNF-QUA-01)`

---

### T36: Conferência das 10 empresas

**What**: Script Python independente e relatório, com a coluna da B3 para o usuário preencher.
**Where**: `.specs/features/e2-universo-indicadores/conferencia-10-empresas.md`
**Depends on**: T35
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: CHK-04, CHK-05, CHK-06

**Done when**:

- [x] CHK-04 coberto por teste nomeado com o ID
- [x] CHK-05 coberto por teste nomeado com o ID
- [x] CHK-06 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `docs(screening): gera a conferência das 10 empresas (RNF-PRE-04)`

---

### T37: Documentos

**What**: Doc 03, rastreabilidade e lista de rotas.
**Where**: `docs/requisitos/03-especificacao-dos-calculos.md`
**Depends on**: T36
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DOC-01, DOC-02

**Done when**:

- [x] DOC-01 coberto por teste nomeado com o ID
- [x] DOC-02 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `docs(screening): atualiza os documentos da E2`

---

## Checks

**C1** - WHEN há várias demonstrações entregues até `asOf` THEN o sistema SHALL escolher a de maior `referenceDate` e, nela, a maior `version` com `receivedAt ≤ asOf`. (PIT-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/current-statement.selector.spec.ts -t "PIT-01"`

**C2** - IF uma demonstração tem `receivedAt` > `asOf` THEN o sistema SHALL ignorá-la em todos os termos do cálculo. (PIT-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/current-statement.selector.spec.ts -t "PIT-02"`

**C3** - IF a versão vigente não tem linhas THEN o sistema SHALL usar a demonstração anterior com linhas e `receivedAt ≤ asOf` e marcar `versao_vigente_sem_linhas` (AD-006). (PIT-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/current-statement.selector.spec.ts -t "PIT-03"`

**C4** - The system SHALL usar só cotações com data ≤ `asOf`. (PIT-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/fundamentals-reader.int-spec.ts -t "PIT-04"`

**C5** - IF o último negócio de um ticker tem mais de `maxSessionsWithoutTrade` pregões de atraso THEN o sistema SHALL tratar o ticker como sem preço. (PIT-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/application/queries/get-fundamentals-as-of/get-fundamentals-as-of.handler.spec.ts -t "PIT-05"`

**C6** - WHEN a demonstração tem a conta `1.01` consolidada THEN o sistema SHALL usar o escopo consolidado em todos os termos; senão, SHALL usar o individual. (PIT-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/current-statement.selector.spec.ts -t "PIT-06"`

**C7** - WHEN os mesmos dados e parâmetros são lidos duas vezes THEN o sistema SHALL devolver o mesmo resultado, com a mesma ordem. (PIT-07, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/application/queries/get-universe/get-universe.handler.spec.ts -t "PIT-07"`

**C8** - WHEN o CNPJ está na tabela de correções THEN o sistema SHALL considerar os tickers cotados do código de emissor indicado. A tabela cobre CSN (`CSNA`), CSN Mineração (`CMIN`), BTG (`BPAC`), Marfrig (`MBRF`), C&A (`CEAB`) e Brisanet (`BRST`). (TKR-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/fca-ticker-corrections.spec.ts -t "TKR-01"`

**C9** - WHEN uma empresa tem ticker ativo no FCA THEN o sistema SHALL acrescentar os tickers cotados com o mesmo prefixo de 4 letras, final `3`, `4`, `5`, `6`, `7`, `8` ou `11` e `ESPECI` iniciando com `ON`, `PN` ou `UNT`. (TKR-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/policies/ticker-completion.policy.spec.ts -t "TKR-02"`

**C10** - The system SHALL derivar a classe do ticker acrescentado pelo `ESPECI`: `ON`→ON, `PN`→PN, `UNT`→UNIT. (TKR-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/policies/ticker-completion.policy.spec.ts -t "TKR-03"`

**C11** - IF um ticker com o prefixo tem final fora da lista de TKR-02 (por exemplo `AZUL53`) THEN o sistema SHALL ignorá-lo. (TKR-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/policies/ticker-completion.policy.spec.ts -t "TKR-04"`

**C12** - The system SHALL aplicar as correções na leitura, sem alterar as tabelas do `market-data`. (TKR-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/fundamentals-reader.int-spec.ts -t "TKR-05"`

**C13** - WHEN a demonstração vigente é uma DFP THEN o sistema SHALL usar como `ebitTtm` a conta `3.05` do exercício. (IND-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/trailing-twelve-months.calculator.spec.ts -t "IND-01"`

**C14** - WHEN a demonstração vigente é um ITR do 1º, 2º ou 3º trimestre THEN o sistema SHALL calcular `ebitTtm = YTD(Y,q) + Anual(Y−1) − YTD(Y−1,q)`, com testes de valores fixos de empresas reais para os 4 casos. (IND-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/trailing-twelve-months.calculator.spec.ts -t "IND-02"`

**C15** - WHEN o ITR tem exercício fora de dezembro THEN o sistema SHALL achar a DFP cuja `referenceDate` é o dia anterior ao início do exercício do ITR. (IND-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/trailing-twelve-months.calculator.spec.ts -t "IND-03"`

**C16** - IF o ITR não traz o comparativo `PREVIOUS` THEN o sistema SHALL usar o acumulado do ITR do mesmo trimestre do ano anterior, entregue até `asOf`. (IND-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/trailing-twelve-months.calculator.spec.ts -t "IND-04"`

**C17** - The system SHALL calcular o valor de `YTD(2026,2)` da WEG a partir da conta 3.05 acumulada = R$ 3.805.395 mil. (IND-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/trailing-twelve-months.calculator.spec.ts -t "IND-05"`

**C18** - The system SHALL calcular `NetWorkingCapital = (AC − CX − AF) − (PC − EF_CP)` e `TangibleCapital = max(CGL, 0) + IMOB` quando `floorNegativeWorkingCapital` é verdadeiro, sem usar o intangível. (IND-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/return-on-capital.calculator.spec.ts -t "IND-06"`

**C19** - WHERE `floorNegativeWorkingCapital` é falso the system SHALL usar o CGL sem piso no capital tangível. (IND-07, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/return-on-capital.calculator.spec.ts -t "IND-07"`

**C20** - The system SHALL calcular `ReturnOnCapital = ebitTtm / TangibleCapital` e `EarningsYield = ebitTtm / EnterpriseValue` com `Decimal`, sem arredondar no domínio. (IND-08, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/return-on-capital.calculator.spec.ts -t "IND-08"`

**C21** - The system SHALL calcular `MarketCap = ações ON × preço ON + ações PN × preço PN`, sem ações em tesouraria, com o preço do PN mais líquido, e sem somar units. (IND-09, AC 1)
Proof: `cd apps/api && pnpm exec vitest run src/modules/screening/domain/services/market-cap.calculator.spec.ts test/integration/fundamentals-reader.int-spec.ts -t "IND-09"`

**C22** - IF uma classe com ações em circulação não tem preço THEN o sistema SHALL usar o preço da outra classe e marcar `preco_estimado`. (IND-10, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/market-cap.calculator.spec.ts -t "IND-10"`

**C23** - IF VM/PL < 0,03 com PL > 0 THEN o sistema SHALL multiplicar as quantidades por 1.000 e marcar `quantidade_acoes_inferida` (AD-005). (IND-11, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/share-scale.policy.spec.ts -t "IND-11"`

**C24** - IF PL ≤ 0 e a quantidade média diária negociada na janela de liquidez é maior que o total de ações THEN o sistema SHALL multiplicar as quantidades por 1.000 e marcar `quantidade_acoes_inferida` (AD-005). (IND-12, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/share-scale.policy.spec.ts -t "IND-12"`

**C25** - The system SHALL calcular `NetDebt = EF_CP + EF_LP − CX − AF` e aceitar valor negativo. (IND-13, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/earnings-yield.calculator.spec.ts -t "IND-13"`

**C26** - WHERE `includeLeasesInDebt` está ligado the system SHALL somar à dívida as contas de arrendamento de `2.01.05` e `2.02.02`, sem somar uma conta e sua subconta. (IND-14, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-statement-figures.translator.spec.ts -t "IND-14"`

**C27** - WHERE `includeMinorityInterestInEv` está ligado the system SHALL somar a conta `2.03.09` à dívida líquida. (IND-15, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/earnings-yield.calculator.spec.ts -t "IND-15"`

**C28** - WHEN EV = 60 e EBIT = 10 (Companhias A e B, livro p. 126) THEN o sistema SHALL calcular EY de 16,67%, nas duas. (IND-16, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/earnings-yield.calculator.spec.ts -t "IND-16"`

**C29** - WHEN uma empresa tem ON e PN (PETR3/PETR4) THEN o sistema SHALL usar o preço de cada classe no valor de mercado. (IND-17, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/market-cap.calculator.spec.ts -t "IND-17"`

**C30** - The system SHALL avaliar os filtros na ordem U1→U10 e registrar só o primeiro motivo que excluiu a empresa. (UNI-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/universe.filter.spec.ts -t "UNI-01"`

**C31** - The system SHALL listar cada empresa uma única vez, por CNPJ, como elegível ou excluída. (UNI-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/universe.filter.spec.ts -t "UNI-02"`

**C32** - IF `status` não é `ATIVO` THEN o sistema SHALL excluir com `nao_listada`. (UNI-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/registry-eligibility.specification.spec.ts -t "UNI-03"`

**C33** - IF não há ticker ativo ON, PN ou UNIT com mercado `Bolsa`, depois das correções THEN o sistema SHALL excluir com `sem_ticker_acao`. (UNI-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/registry-eligibility.specification.spec.ts -t "UNI-04"`

**C34** - IF a empresa tem ticker BDR ativo ou cotação com `ESPECI` iniciando com `DR` THEN o sistema SHALL excluir com `estrangeira_bdr`. (UNI-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/registry-eligibility.specification.spec.ts -t "UNI-05"`

**C35** - IF o setor econômico B3 da empresa é `Financeiro` THEN o sistema SHALL excluir com `setor_financeiro`. (UNI-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/sector-exclusion.policy.spec.ts -t "UNI-06"`

**C36** - IF o setor econômico B3 da empresa é `Utilidade Pública` THEN o sistema SHALL excluir com `setor_utilidade_publica`. (UNI-07, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/sector-exclusion.policy.spec.ts -t "UNI-07"`

**C37** - IF a empresa não tem classificação B3 e seu `SETOR_ATIV`, inclusive a variante `Emp. Adm. Part. - <setor>`, está na lista de 03 §1.2 THEN o sistema SHALL excluir com o motivo do grupo. (UNI-08, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/sector-exclusion.policy.spec.ts -t "UNI-08"`

**C38** - IF a demonstração vigente não existe ou tem `referenceDate` anterior a `asOf − maxStatementAgeDays` THEN o sistema SHALL excluir com `dados_desatualizados`. (UNI-09, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/registry-eligibility.specification.spec.ts -t "UNI-09"`

**C39** - IF falta um termo do EBIT, uma conta de 03 §2.2 ou §2.4, a composição de capital, ou o preço de todas as classes THEN o sistema SHALL excluir com `dados_incompletos`. (UNI-10, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/financial-eligibility.specification.spec.ts -t "UNI-10"`

**C40** - The system SHALL calcular a liquidez como a média de `volume` nos últimos `liquidityWindowSessions` pregões, contando zero nos pregões sem negócio, e usar o maior valor entre os tickers. (UNI-11, AC 1)
Proof: `cd apps/api && pnpm exec vitest run src/modules/screening/domain/services/liquidity.calculator.spec.ts test/integration/fundamentals-reader.int-spec.ts -t "UNI-11"`

**C41** - IF a liquidez é menor que `minDailyLiquidity` THEN o sistema SHALL excluir com `baixa_liquidez`. (UNI-12, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/financial-eligibility.specification.spec.ts -t "UNI-12"`

**C42** - IF o valor de mercado é menor que `minMarketCap` THEN o sistema SHALL excluir com `valor_mercado_abaixo_minimo`. (UNI-13, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/financial-eligibility.specification.spec.ts -t "UNI-13"`

**C43** - WHERE `excludeJudicialRecovery` está ligado, IF `issuerStatus` contém `RECUPERAÇÃO`, `FALIDA`, `FALÊNCIA` ou `LIQUIDAÇÃO` THEN o sistema SHALL excluir com `recuperacao_judicial`. (UNI-14, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/financial-eligibility.specification.spec.ts -t "UNI-14"`

**C44** - IF o capital tangível é ≤ 0 THEN o sistema SHALL excluir com `capital_tangivel_nao_positivo`. (UNI-15, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/financial-eligibility.specification.spec.ts -t "UNI-15"`

**C45** - IF o EV é ≤ 0 THEN o sistema SHALL excluir com `ev_nao_positivo`. (UNI-16, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/financial-eligibility.specification.spec.ts -t "UNI-16"`

**C46** - The system SHALL mostrar como ticker representativo o de maior volume médio, desempatando pela ordem alfabética. (UNI-17, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/liquidity.calculator.spec.ts -t "UNI-17"`

**C47** - WHEN `asOf − receivedAt` da demonstração vigente é ≤ `recentResultsDays` THEN o sistema SHALL marcar `resultado_recente` e manter a empresa elegível. (UNI-18, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-candidate.factory.spec.ts -t "UNI-18"`

**C48** - WHILE `blockRecentResults` está ligado the system SHALL devolver `isPurchaseBlocked` verdadeiro para a empresa com `resultado_recente`. (UNI-19, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-candidate.factory.spec.ts -t "UNI-19"`

**C49** - WHEN `SETOR_ATIV` é `Emp. Adm. Part. - Sem Setor Principal` e não há classificação B3 THEN o sistema SHALL manter a empresa no universo com a marcação `setor_indefinido`. (UNI-20, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/sector-exclusion.policy.spec.ts -t "UNI-20"`

**C50** - The system SHALL devolver, em cada excluída, o código do motivo, o texto em pt-BR e os valores que causaram a exclusão. (UNI-21, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/universe.filter.spec.ts -t "UNI-21"`

**C51** - The system SHALL guardar os parâmetros `minDailyLiquidity`, `liquidityWindowSessions`, `minMarketCap`, `maxStatementAgeDays`, `recentResultsDays`, `blockRecentResults`, `floorNegativeWorkingCapital`, `includeLeasesInDebt`, `includeMinorityInterestInEv`, `maxSessionsWithoutTrade`, `excludeJudicialRecovery` e `excludedSectors`. (CFG-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/value-objects/screening-parameters.vo.spec.ts -t "CFG-01"`

**C52** - WHEN nenhum parâmetro foi salvo THEN o sistema SHALL usar R$ 1.000.000/dia, 42 pregões, R$ 1 bilhão, 200 dias, 7 dias, bloqueio ligado, piso ligado, arrendamento e minoritários desligados, 5 pregões, exclusão de recuperação ligada e os setores Financeiro e Utilidade Pública. (CFG-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/value-objects/screening-parameters.vo.spec.ts -t "CFG-02"`

**C53** - IF um valor está fora da faixa THEN o sistema SHALL recusar com `422` e dizer qual é a faixa, sem salvar nenhum parâmetro. (CFG-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/value-objects/screening-parameters.vo.spec.ts -t "CFG-03"`

**C54** - WHEN o usuário salva parâmetros THEN a próxima leitura do universo SHALL usar os novos valores, sem reimportar dados. (CFG-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/application/use-cases/save-screening-parameters/save-screening-parameters.use-case.spec.ts -t "CFG-04"`

**C55** - WHEN o usuário escolhe o preset Amplo, Padrão ou Grandes THEN a tela SHALL preencher `minMarketCap` com R$ 300 milhões, R$ 1 bilhão ou R$ 5 bilhões. (CFG-05, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/settings/components/screening-parameters-form.test.tsx -t "CFG-05"`

**C56** - WHEN o usuário digita um `minMarketCap` diferente dos presets THEN a tela SHALL mostrar o preset Personalizado. (CFG-06, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/settings/components/screening-parameters-form.test.tsx -t "CFG-06"`

**C57** - WHEN o usuário usa "Restaurar padrões do livro" THEN o sistema SHALL voltar todos os valores ao padrão e a tela SHALL mostrar os valores restaurados. (CFG-07, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/settings/components/screening-parameters-form.test.tsx -t "CFG-07"`

**C58** - WHILE um parâmetro difere do padrão a tela SHALL mostrar um aviso junto dele. (CFG-08, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/settings/components/screening-parameters-form.test.tsx -t "CFG-08"`

**C59** - WHILE um setor está reincluído a tela SHALL mostrar "Diverge da metodologia do livro (p. 105)". (CFG-09, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/settings/components/screening-parameters-form.test.tsx -t "CFG-09"`

**C60** - The system SHALL mostrar em cada parâmetro o padrão, a faixa permitida e a referência (livro ou "Adaptação B3"). (CFG-10, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/value-objects/screening-parameters.vo.spec.ts -t "CFG-10"`

**C61** - WHEN o usuário abre `/universo` THEN a tela SHALL mostrar a data-base, o total de elegíveis e o total de excluídas. (WEB-01, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/universe-page.test.tsx -t "WEB-01"`

**C62** - The system SHALL mostrar, em cada elegível, ticker, nome, setor, valor de mercado, liquidez, ROC, EY e marcações, em ordem alfabética de ticker. (WEB-02, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/eligible-companies-table.test.tsx -t "WEB-02"`

**C63** - WHEN o usuário escolhe uma data no campo de data-base THEN a tela SHALL recarregar as duas listas para essa data. (WEB-03, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/universe-page.test.tsx -t "WEB-03"`

**C64** - WHEN o usuário abre a lista de excluídas e escolhe um motivo no filtro THEN a tela SHALL mostrar só as excluídas com aquele motivo e os valores que causaram a exclusão. (WEB-04, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/excluded-companies-table.test.tsx -t "WEB-04"`

**C65** - WHEN a empresa tem `resultado_recente` THEN a tela SHALL mostrar um ícone com o tooltip "Resultado divulgado há N dias. O livro recomenda aguardar (p. 105)". (WEB-05, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/eligible-companies-table.test.tsx -t "WEB-05"`

**C66** - IF não há cotação importada THEN a tela SHALL mostrar um estado vazio com um link para `/dados`. (WEB-06, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/universe-page.test.tsx -t "WEB-06"`

**C67** - WHILE a lista carrega a tela SHALL mostrar um esqueleto. (WEB-07, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/universe-page.test.tsx -t "WEB-07"`

**C68** - IF a API responde com erro THEN a tela SHALL mostrar o `detail` em pt-BR e um botão "Tentar novamente", que refaz a leitura. (WEB-08, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/pages/universe-page.test.tsx -t "WEB-08"`

**C69** - IF o filtro de motivo não encontra empresas THEN a tela SHALL mostrar "Nenhuma empresa excluída por este motivo". (WEB-09, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/excluded-companies-table.test.tsx -t "WEB-09"`

**C70** - The system SHALL mostrar o aviso legal na tela do universo e na tela de configurações. (WEB-10, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/app/layouts/app-shell.test.tsx -t "WEB-10"`

**C71** - WHEN o usuário abre `/configuracoes` THEN a tela SHALL carregar os parâmetros salvos, e o botão "Salvar" SHALL confirmar com uma mensagem. (WEB-11, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/settings/components/screening-parameters-form.test.tsx -t "WEB-11"`

**C72** - The system SHALL mostrar as duas telas sem rolagem horizontal da página a 360 px e a 1280 px, com as listas rolando dentro do próprio contêiner. (WEB-12, AC 1)
Proof: `cd apps/e2e && pnpm exec playwright test tests/universe.e2e.ts -g "WEB-12"`

**C73** - The system SHALL incluir "Universo" e "Configurações" no menu do app shell. (WEB-13, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/app/layouts/app-shell.test.tsx -t "WEB-13"`

**C74** - WHEN recebe `GET /api/v1/universe?asOf=YYYY-MM-DD` THEN a API SHALL responder `200` com data-base, elegíveis e excluídas no formato de `@mf/contracts`, com decimais em `string`. (API-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "API-01"`

**C75** - WHEN `asOf` é omitido THEN a API SHALL usar o último pregão importado. (API-02, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "API-02"`

**C76** - IF `asOf` é uma data futura THEN a API SHALL responder `422` com o código `SCREENING_AS_OF_IN_FUTURE`. (API-03, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "API-03"`

**C77** - IF `asOf` não está no formato `YYYY-MM-DD` THEN a API SHALL responder `400` em Problem Details. (API-04, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "API-04"`

**C78** - IF não há cotação com data ≤ `asOf` THEN a API SHALL responder `422` com o código `SCREENING_NO_QUOTES`. (API-05, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "API-05"`

**C79** - WHEN recebe `GET /api/v1/screening-parameters` THEN a API SHALL responder `200` com os valores, os padrões, as faixas e as referências. (API-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/screening-parameters-http.int-spec.ts -t "API-06"`

**C80** - WHEN recebe `PUT /api/v1/screening-parameters` válido THEN a API SHALL salvar e responder `200` com os novos valores. (API-07, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/screening-parameters-http.int-spec.ts -t "API-07"`

**C81** - WHEN recebe `POST /api/v1/screening-parameters/restore-defaults` THEN a API SHALL restaurar os padrões e responder `200`. (API-08, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/screening-parameters-http.int-spec.ts -t "API-08"`

**C82** - The system SHALL ler os dados de `market-data` só pela facade do `index.ts`, por meio de um adapter que implementa o port `FundamentalsProvider`. (API-09, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/infrastructure/adapters/market-data-fundamentals.adapter.spec.ts -t "API-09"`

**C83** - WHEN o universo é calculado THEN o sistema SHALL registrar em log `asOf`, o número de elegíveis e de excluídas e a duração em ms. (API-10, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/application/queries/get-universe/get-universe.handler.spec.ts -t "API-10"`

**C84** - WHEN a prova roda sobre uma cópia de `data/app.db` THEN o relatório `real-proof.md` SHALL registrar elegíveis e excluídas por motivo para 2026-10-30. (CHK-01, AC 1)
Proof: walk - `real-universe-proof.ts` sobre cópia de `data/app.db`, números registrados em `real-proof.md`

**C85** - The real proof SHALL mostrar Ambev e Vale com valor de mercado acima de R$ 100 bilhões, e CSN e Klabin fora dos motivos `sem_ticker_acao` e `dados_incompletos`. (CHK-02, AC 1)
Proof: walk - `real-universe-proof.ts` sobre cópia de `data/app.db`, números registrados em `real-proof.md`

**C86** - The real proof SHALL medir o tempo do cálculo, em comparação com o limite de 5 s da RNF-DES-01. (CHK-03, AC 1)
Proof: walk - `real-universe-proof.ts` sobre cópia de `data/app.db`, números registrados em `real-proof.md`

**C87** - WHEN o script independente roda sobre `data/raw` THEN o relatório `conferencia-10-empresas.md` SHALL comparar EBIT LTM, imobilizado e dívida de 10 empresas, com diferença esperada de 0. (CHK-04, AC 1)
Proof: `f=.specs/features/e2-universo-indicadores/conferencia-10-empresas.md; test $(grep -c '^[|] EBIT LTM ' $f) -ge 10 && test $(grep -c '^[|] Imobilizado (1.02.03) ' $f) -ge 10 && test $(grep -c '^[|] Empréstimos CP (2.01.04) ' $f) -ge 10 && grep -q 'Divergências entre o script e o sistema: \*\*0\*\*' $f && grep -q 'VM publicado pela B3 (usuário)' $f && grep -q '^## Valor de mercado publicado pela B3' $f && grep -q '^## Documentos conferidos no ENET' $f && grep -q 'Como preencher' $f`

**C88** - The report SHALL ter uma coluna de valor de mercado da B3 preenchida pelo usuário, com a diferença calculada e o limite de 1%. (CHK-05, AC 1)
Proof: `python3 -I .specs/features/e2-universo-indicadores/conferencia/calcula-diferencas.py`

**C89** - IF o usuário não preencheu o relatório THEN a E2 SHALL ficar registrada como aberta em `07-rastreabilidade.md`. (CHK-06, AC 1)
Proof: walk - relatório `conferencia-10-empresas.md` gerado pelo script e preenchido pelo usuário

**C90** - WHEN a E2 termina THEN o doc 03 SHALL descrever as regras de AD-005 (§2.3), AD-006 (§0) e AD-007 (§1.1), marcadas como [Adaptação B3]. (DOC-01, AC 1)
Proof: `python3 -I .specs/features/e2-universo-indicadores/conferencia/confere-documentos.py doc-01`

**C91** - WHEN a E2 termina THEN `07-rastreabilidade.md` SHALL mostrar o status de RF-UNI-01 a 05, RF-IND-01 a 04, RF-CFG-01, RNF-PRE-01, 03, 04 e RNF-QUA-01, 02. (DOC-02, AC 1)
Proof: `python3 -I .specs/features/e2-universo-indicadores/conferencia/confere-documentos.py doc-02`

**C92** - The system SHALL ter cobertura ≥ 90% de linhas e branches em `domain/` de `screening` e nos novos arquivos de domínio de `market-data`. (DOC-03, AC 1)
Proof: `sh -c "cd apps/api && pnpm exec vitest run --project unit --coverage"`

**C93** - WHEN o cadastro é importado THEN o sistema SHALL guardar BOLSA de qualquer situação e ATIVO de outros mercados, um por CNPJ, com BOLSA preferida (UNI-22, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-company.parser.spec.ts -t "UNI-22"`

**C94** - IF `ATIVO` sem BOLSA tem ticker ativo em Bolsa THEN U1 SHALL aceitá-la (UNI-23, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/services/universe-filter/registry-eligibility.specification.spec.ts -t "UNI-23"`

**C95** - IF sem BOLSA e sem ticker ativo em Bolsa THEN a empresa SHALL ficar fora das duas listas (UNI-24, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "UNI-24"`

**C96** - Tabela de correções SHALL cobrir `OBTC` e `MLAS` (TKR-06, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/fca-ticker-corrections.spec.ts -t "TKR-06"`

**C97** - Total ≥ 3× ou ≤ 1/3 do anterior SHALL marcar `quantidade_acoes_suspeita` e manter o valor (IND-18, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/screening/domain/policies/share-count-jump.policy.spec.ts -t "IND-18"`

**C98** - A marcação SHALL aparecer como "Quantidade de ações suspeita" (WEB-14, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/ranking/components/eligible-companies-table.test.tsx -t "WEB-14"`

**C99** - Reenviar o mesmo arquivo depois de mudar a versão do parser SHALL importá-lo de novo (UNI-25, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "UNI-25"`

**C100** - WHEN a versão vigente está sem linhas THEN `resultado_recente` e `isPurchaseBlocked` SHALL usar o `receivedAt` dela. (UNI-26, AC 1)
Proof: `cd apps/api && pnpm exec vitest run src/modules/market-data/domain/services/current-statement.selector.spec.ts src/modules/screening/domain/services/universe-candidate.factory.spec.ts test/integration/universe-http.int-spec.ts -t "UNI-26"`

**C101** - WHEN recebe `GET /api/v1/universe` THEN a API SHALL devolver em `reasons` os 12 motivos, com código e texto, mesmo os sem empresa. (API-11, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/universe-http.int-spec.ts -t "API-11"`

**C102** - `<context>.module.ts` SHALL poder importar `modules/<outro>/index.ts`, e controller, domínio e application SHALL continuar proibidos. (ARCH-08, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/dependency-rules.int-spec.ts -t "ARCH-0[58]"`

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** Execução por lotes de subagentes - user: "aprovado com subagents"; AD-009 - user: "Aceitar FCA como prova (Recomendado)"; AD-010 - user: "Marcar e manter (Recomendado)"
**Dispatched:** Lote 1 (T1-T8) returned, HEAD 348ebd9; Lote 2 (T9-T15) returned, HEAD 1a5a434; Lote 3 (T16-T26) returned, HEAD ed3a2fb; Lote 4 (T27-T33) returned, HEAD 10e521b; Lote 5 (T38-T41, T34-T37) returned, HEAD 625626a; Verifier returned, HEAD 3a59db4; Correção dos achados
**Walked:** Sobre cópia temporária de `data/app.db` (API em produção na porta 3100, servindo a web): em `/dados` reenviei `cad_cia_aberta.csv` e confirmei; `/universo` mostrou data-base 30/10/2026, 109 elegíveis e 414 excluídas, com ABEV3, VALE3, CSNA3, GGPS3 e LAVV3 na tela; em `/configuracoes`, desligar Financeiro mostrou "Diverge da metodologia do livro (p. 105)"; a 360 px, sem rolagem horizontal da página. Para reproduzir: subir a API com `DATABASE_URL` na cópia. A lista por fixtures e os demais estados estão em `apps/e2e/tests/universe.e2e.ts`. Prova real: `pnpm --filter api proof:universe`, conferência em `conferencia-10-empresas.md`.

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7
```

Execution is strictly sequential - there is no intra-phase parallelism.
