# E1 — Ingestão de dados Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/e1-ingestao-dados/design.md`
**Status**: Approved
**Approved**: 2026-10-30 - user: "aprovado"
**Mutations**: 5
**Build**: `pnpm build; pnpm typecheck; pnpm lint; pnpm depcruise`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `AGENTS.md`, `.claude/rules/testing.md`, `.claude/rules/patterns.md`, `apps/api/vitest.config.ts`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| `@mf/shared-kernel` | unit | ≥ 90% de linhas e branches, sem mocks | `packages/shared-kernel/src/**/*.spec.ts` | `pnpm --filter @mf/shared-kernel test` |
| `@mf/contracts` | unit | Aceita o válido e rejeita o inválido | `packages/contracts/src/**/*.spec.ts` | `pnpm --filter @mf/contracts test` |
| Domínio e aplicação de `market-data` | unit | Domínio ≥ 90%; 1:1 com os critérios; fakes na aplicação | `apps/api/src/modules/market-data/{domain,application}/**/*.spec.ts` | `pnpm --filter api test` |
| Parsers (ACL) e I/O compartilhado | unit | Fixtures reais; feliz e cada erro de layout | `apps/api/src/**/*.spec.ts` | `pnpm --filter api test` |
| Persistência, casos de uso com banco e HTTP | integration | Feliz, borda e erro; SQLite temporário | `apps/api/test/integration/*.int-spec.ts` | `pnpm --filter api test:int` |
| Web | unit | Cada estado e cada controle; MSW | `apps/web/src/**/*.test.tsx` | `pnpm --filter web test` |
| Fluxo de upload | e2e | Caminho crítico | `apps/e2e/tests/*.e2e.ts` | `pnpm --filter e2e test` |
| Documentação e prova manual | none | Gate de build | - | build gate only |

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

### Phase 1: Foundation

```
T1 → T2 → T3 → T4 → T5
```

### Phase 2: Shared I/O

```
T6 → T7 → T8 → T9
```

### Phase 3: Domain

```
T10 → T11 → T12 → T13 → T14
```

### Phase 4: Parsers (ACL)

```
T15 → T16 → T17 → T18 → T19 → T20 → T21 → T22
```

### Phase 5: Application + persistence

```
T23 → T24 → T25 → T26 → T27 → T28 → T29 → T30
```

### Phase 6: API

```
T31 → T32 → T33 → T34 → T35
```

### Phase 7: Web

```
T36 → T37 → T38 → T39 → T40 → T41 → T42
```

### Phase 8: Fechamento

```
T43 → T44
```

---

## Task Breakdown

### T1: shared-kernel — `Cnpj`

**What**: VO que valida formato e dígitos do CNPJ.
**Where**: `packages/shared-kernel/src/values/cnpj.ts`
**Depends on**: None
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: FCA-05

**Done when**:

- [x] FCA-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(shared-kernel): adiciona o VO Cnpj`

---

### T2: shared-kernel — `Ticker`

**What**: VO de ticker com o padrão `^[A-Z][A-Z0-9]{2}[A-Z][0-9]{1,2}B?$`.
**Where**: `packages/shared-kernel/src/values/ticker.ts`
**Depends on**: T1
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: suporte aos critérios seguintes

**Done when**:

- [x] Testes do comportamento público passam
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(shared-kernel): adiciona o VO Ticker`

---

### T3: Fixtures reais reduzidas

**What**: Recorta dos arquivos reais as fixtures CVM, COTAHIST, Ibovespa, setorial e SGS, com README de origem.
**Where**: `apps/api/test/fixtures/README.md`
**Depends on**: T2
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: END-01

**Done when**:

- [x] END-01 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `test(market-data): adiciona fixtures reais reduzidas`

---

### T4: Schema e migração de `market-data`

**What**: Cria as tabelas do design com o prefixo `market_data_`.
**Where**: `apps/api/prisma/schema/market-data.prisma`
**Depends on**: T3
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: END-06

**Done when**:

- [x] END-06 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): cria o schema e a migração`

---

### T5: Unit of work para escrita longa

**What**: Timeout de 10 min e `maxWait` de 2 min na transação.
**Where**: `apps/api/src/shared/infrastructure/prisma/transaction.ts`
**Depends on**: T4
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: suporte aos critérios seguintes

**Done when**:

- [x] Testes do comportamento público passam
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `fix(api): amplia o timeout da unit of work para importações`

---

### T6: `ZipReader` protegido

**What**: Leitura em streaming com proteção contra zip-slip e zip-bomb.
**Where**: `apps/api/src/shared/infrastructure/files/zip-reader.ts`
**Depends on**: None (fase anterior concluída)
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UPL-09, UPL-10

**Done when**:

- [x] UPL-09 coberto por teste nomeado com o ID
- [x] UPL-10 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(api): adiciona leitor de zip protegido`

---

### T7: `Latin1LineReader`

**What**: Linhas decodificadas de Latin-1 para UTF-8 em streaming.
**Where**: `apps/api/src/shared/infrastructure/files/latin1-line-reader.ts`
**Depends on**: T6
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: REL-07

**Done when**:

- [x] REL-07 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(api): adiciona leitor de linhas latin-1`

---

### T8: `HttpDownloader`

**What**: Download condicional para arquivo, com User-Agent, intervalo por host e retentativas.
**Where**: `apps/api/src/shared/infrastructure/http/http-downloader.ts`
**Depends on**: T7
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DL-03, DL-05, DL-06, DL-07, DL-08

**Done when**:

- [x] DL-03 coberto por teste nomeado com o ID
- [x] DL-05 coberto por teste nomeado com o ID
- [x] DL-06 coberto por teste nomeado com o ID
- [x] DL-07 coberto por teste nomeado com o ID
- [x] DL-08 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(api): adiciona downloader condicional`

---

### T9: `FileStorage`

**What**: Guarda arquivos em `data/raw/`: substitui pelo nome e apaga.
**Where**: `apps/api/src/shared/infrastructure/files/file-storage.ts`
**Depends on**: T8
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: suporte aos critérios seguintes

**Done when**:

- [x] Testes do comportamento público passam
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(api): adiciona armazenamento de arquivos brutos`

---

### T10: `FinancialStatement` e versão vigente

**What**: Aggregate e `StatementVersionPolicy`.
**Where**: `src/modules/market-data/domain/model/financial-statement.aggregate.ts`
**Depends on**: None (fase anterior concluída)
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: STM-04, STM-05

**Done when**:

- [x] STM-04 coberto por teste nomeado com o ID
- [x] STM-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): modela demonstrações e versão vigente`

---

### T11: `Company` e `TickerListing`

**What**: Modelos de cadastro e de ticker com classe e situação.
**Where**: `src/modules/market-data/domain/model/company.aggregate.ts`
**Depends on**: T10
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: suporte aos critérios seguintes

**Done when**:

- [x] Testes do comportamento público passam
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): modela empresa e ticker`

---

### T12: `DataImport` e `ImportRun`

**What**: Aggregates com transições de estado, incluindo a falha por interrupção.
**Where**: `src/modules/market-data/domain/model/import-run.aggregate.ts`
**Depends on**: T11
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: suporte aos critérios seguintes

**Done when**:

- [x] Testes do comportamento público passam
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): modela importação e execução`

---

### T13: Planejadores de atualização

**What**: `QuoteUpdatePlanner`, `CdiRequestPlanner` e `compoundDailyRates`.
**Where**: `src/modules/market-data/domain/services/quote-update.planner.ts`
**Depends on**: T12
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: COT-07, COT-08, BEN-01, BEN-03

**Done when**:

- [x] COT-07 coberto por teste nomeado com o ID
- [x] COT-08 coberto por teste nomeado com o ID
- [x] BEN-01 coberto por teste nomeado com o ID
- [x] BEN-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): planeja atualizações de cotações e CDI`

---

### T14: Frescor e prazos CVM

**What**: `DataFreshnessPolicy` e `CvmDeadlineCalendar`.
**Where**: `src/modules/market-data/domain/policies/data-freshness.policy.ts`
**Depends on**: T13
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: suporte aos critérios seguintes

**Done when**:

- [x] Testes do comportamento público passam
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): avalia frescor dos dados e prazos da CVM`

---

### T15: Parser do cadastro CVM

**What**: Lê `cad_cia_aberta.csv` filtrando `TP_MERC = BOLSA`.
**Where**: `src/modules/market-data/infrastructure/gateways/cvm/cvm-company.parser.ts`
**Depends on**: None (fase anterior concluída)
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: CAD-01, CAD-02

**Done when**:

- [x] CAD-01 coberto por teste nomeado com o ID
- [x] CAD-02 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): interpreta o cadastro da CVM (RF-ING-02)`

---

### T16: Parser do FCA

**What**: Lê o ZIP do FCA, usa a maior versão e ignora códigos inválidos.
**Where**: `src/modules/market-data/infrastructure/gateways/cvm/fca-ticker.parser.ts`
**Depends on**: T15
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: FCA-01, FCA-02, FCA-03, FCA-04

**Done when**:

- [x] FCA-01 coberto por teste nomeado com o ID
- [x] FCA-02 coberto por teste nomeado com o ID
- [x] FCA-03 coberto por teste nomeado com o ID
- [x] FCA-04 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): interpreta os tickers do FCA (RF-ING-03)`

---

### T17: Parser de ITR e DFP

**What**: Lê índice, DRE, BPA, BPP e composição do capital em streaming.
**Where**: `src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.ts`
**Depends on**: T16
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: STM-01, STM-02, STM-03, STM-06, STM-07, STM-08, STM-09, STM-10, STM-11, REL-04, REL-06

**Done when**:

- [x] STM-01 coberto por teste nomeado com o ID
- [x] STM-02 coberto por teste nomeado com o ID
- [x] STM-03 coberto por teste nomeado com o ID
- [x] STM-06 coberto por teste nomeado com o ID
- [x] STM-07 coberto por teste nomeado com o ID
- [x] STM-08 coberto por teste nomeado com o ID
- [x] STM-09 coberto por teste nomeado com o ID
- [x] STM-10 coberto por teste nomeado com o ID
- [x] STM-11 coberto por teste nomeado com o ID
- [x] REL-04 coberto por teste nomeado com o ID
- [x] REL-06 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): interpreta ITR e DFP (RF-ING-01)`

---

### T18: Parser COTAHIST

**What**: Fatiamento por posição, filtros e validação de layout.
**Where**: `src/modules/market-data/infrastructure/gateways/b3/cotahist.parser.ts`
**Depends on**: T17
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: COT-01, COT-02, COT-03, COT-04, COT-05, REL-05

**Done when**:

- [x] COT-01 coberto por teste nomeado com o ID
- [x] COT-02 coberto por teste nomeado com o ID
- [x] COT-03 coberto por teste nomeado com o ID
- [x] COT-04 coberto por teste nomeado com o ID
- [x] COT-05 coberto por teste nomeado com o ID
- [x] REL-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): interpreta o COTAHIST (RF-ING-04)`

---

### T19: Tradutor SGS

**What**: Converte a resposta da série 12 em pontos com fração diária.
**Where**: `src/modules/market-data/infrastructure/gateways/bcb/sgs-cdi.translator.ts`
**Depends on**: T18
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: BEN-02

**Done when**:

- [x] BEN-02 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): traduz o CDI do SGS (RF-ING-05)`

---

### T20: Parser do Ibovespa

**What**: Lê a matriz dia × mês do CSV da B3.
**Where**: `src/modules/market-data/infrastructure/gateways/b3/ibovespa.parser.ts`
**Depends on**: T19
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: BEN-04, BEN-05, BEN-06

**Done when**:

- [x] BEN-04 coberto por teste nomeado com o ID
- [x] BEN-05 coberto por teste nomeado com o ID
- [x] BEN-06 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): interpreta o CSV do Ibovespa (RF-ING-06)`

---

### T21: Parser da planilha setorial

**What**: Lê ZIP ou XLSX, herda células vazias e pula cabeçalhos repetidos.
**Where**: `src/modules/market-data/infrastructure/gateways/b3/sector-classification.parser.ts`
**Depends on**: T20
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SET-01, SET-02, SET-03

**Done when**:

- [x] SET-01 coberto por teste nomeado com o ID
- [x] SET-02 coberto por teste nomeado com o ID
- [x] SET-03 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): interpreta a classificação setorial`

---

### T22: Detector de tipo

**What**: Identifica o tipo pelo nome e pelo conteúdo.
**Where**: `src/modules/market-data/infrastructure/gateways/file-type.detector.ts`
**Depends on**: T21
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UPL-06, UPL-07

**Done when**:

- [x] UPL-06 coberto por teste nomeado com o ID
- [x] UPL-07 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): detecta o tipo do arquivo importado`

---

### T23: Repositórios de demonstrações

**What**: Upsert em lotes com `is_current` definido pela política.
**Where**: `src/modules/market-data/infrastructure/persistence/prisma-financial-statement.repository.ts`
**Depends on**: None (fase anterior concluída)
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: suporte aos critérios seguintes

**Done when**:

- [x] Testes do comportamento público passam
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): persiste demonstrações`

---

### T24: Repositórios de cadastro, cotação, benchmark e setor

**What**: Upserts em lotes e troca integral da classificação.
**Where**: `src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.ts`
**Depends on**: T23
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: COT-06, BEN-07, SET-04

**Done when**:

- [x] COT-06 coberto por teste nomeado com o ID
- [x] BEN-07 coberto por teste nomeado com o ID
- [x] SET-04 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): persiste cadastro, cotações, benchmarks e setores`

---

### T25: Repositórios de importação e execução

**What**: Persistem `DataImport`, `ImportRun`, validadores e prévias.
**Where**: `src/modules/market-data/infrastructure/persistence/prisma-import-run.repository.ts`
**Depends on**: T24
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: suporte aos critérios seguintes

**Done when**:

- [x] Testes do comportamento público passam
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): persiste importações e execuções`

---

### T26: `ImportFileUseCase`

**What**: Único caminho de escrita: hash, parse, transação e registro.
**Where**: `src/modules/market-data/application/use-cases/import-file/import-file.use-case.ts`
**Depends on**: T25
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: REL-01, REL-02, REL-03, REL-08, REG-01

**Done when**:

- [x] REL-01 coberto por teste nomeado com o ID
- [x] REL-02 coberto por teste nomeado com o ID
- [x] REL-03 coberto por teste nomeado com o ID
- [x] REL-08 coberto por teste nomeado com o ID
- [x] REG-01 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): importa arquivo de forma atômica e idempotente`

---

### T27: Provedor de arquivos de origem

**What**: Lista fechada de URLs de 02, com validadores persistidos.
**Where**: `src/modules/market-data/infrastructure/gateways/source-file.provider.ts`
**Depends on**: T26
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DL-04, DL-10, COT-09

**Done when**:

- [x] DL-04 coberto por teste nomeado com o ID
- [x] DL-10 coberto por teste nomeado com o ID
- [x] COT-09 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): baixa arquivos das fontes oficiais`

---

### T28: Execução em segundo plano

**What**: `StartImportRunUseCase` e `ProcessImportRunUseCase`, com falha isolada por fonte.
**Where**: `src/modules/market-data/application/use-cases/process-import-run/process-import-run.use-case.ts`
**Depends on**: T27
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DL-09

**Done when**:

- [x] DL-09 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): processa execuções de importação`

---

### T29: Casos de uso de upload

**What**: Prévia, descarte e expiração em 24 h.
**Where**: `src/modules/market-data/application/use-cases/preview-upload/preview-upload.use-case.ts`
**Depends on**: T28
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UPL-12

**Done when**:

- [x] UPL-12 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): gera e expira prévias de upload`

---

### T30: Consultas de situação e histórico

**What**: `GetDataStatusHandler` e `ListDataImportsHandler` com o reader.
**Where**: `src/modules/market-data/application/queries/get-data-status/get-data-status.handler.ts`
**Depends on**: T29
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: suporte aos critérios seguintes

**Done when**:

- [x] Testes do comportamento público passam
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): consulta situação e histórico`

---

### T31: Contratos

**What**: DTOs Zod de execução, prévia, situação e histórico.
**Where**: `packages/contracts/src/market-data/data-imports.dto.ts`
**Depends on**: None (fase anterior concluída)
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: suporte aos critérios seguintes

**Done when**:

- [x] Testes do comportamento público passam
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(contracts): adiciona contratos de importação`

---

### T32: Módulo e rotas de atualização

**What**: `POST updates`, `GET runs/:id` e recuperação no boot.
**Where**: `src/modules/market-data/presentation/http/data-import-updates.controller.ts`
**Depends on**: T31
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: DL-01, DL-02, DL-11

**Done when**:

- [x] DL-01 coberto por teste nomeado com o ID
- [x] DL-02 coberto por teste nomeado com o ID
- [x] DL-11 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): expõe a atualização de dados`

---

### T33: Rotas de upload

**What**: Prévia, remoção e confirmação via multer em disco.
**Where**: `src/modules/market-data/presentation/http/data-import-uploads.controller.ts`
**Depends on**: T32
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UPL-03, UPL-08, UPL-11, UPL-13

**Done when**:

- [x] UPL-03 coberto por teste nomeado com o ID
- [x] UPL-08 coberto por teste nomeado com o ID
- [x] UPL-11 coberto por teste nomeado com o ID
- [x] UPL-13 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): expõe o upload com prévia (RF-ING-07)`

---

### T34: Rotas de situação e histórico

**What**: `GET status` e `GET` paginado.
**Where**: `src/modules/market-data/presentation/http/data-imports.controller.ts`
**Depends on**: T33
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: suporte aos critérios seguintes

**Done when**:

- [x] Testes do comportamento público passam
- [x] Gate passa: `pnpm test && pnpm --filter api test:int`

**Tests**: integration
**Gate**: full

**Commit**: `feat(market-data): expõe situação e histórico (RF-ING-09)`

---

### T35: Agendamento

**What**: Env dos crons e jobs pelo `SchedulerRegistry`.
**Where**: `src/modules/market-data/presentation/jobs/market-data-update.job.ts`
**Depends on**: T34
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: SCH-01, SCH-02, SCH-03, SCH-04, SCH-05, SCH-06

**Done when**:

- [x] SCH-01 coberto por teste nomeado com o ID
- [x] SCH-02 coberto por teste nomeado com o ID
- [x] SCH-03 coberto por teste nomeado com o ID
- [x] SCH-04 coberto por teste nomeado com o ID
- [x] SCH-05 coberto por teste nomeado com o ID
- [x] SCH-06 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(market-data): agenda as atualizações (RF-ING-10)`

---

### T36: Base de dados da web

**What**: `api-client`, `query-client`, `format`, TanStack Query, sonner e MSW.
**Where**: `apps/web/src/lib/api-client.ts`
**Depends on**: None (fase anterior concluída)
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: suporte aos critérios seguintes

**Done when**:

- [x] Testes do comportamento público passam
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): adiciona cliente de API e consultas`

---

### T37: Página `/dados` e situação

**What**: Rota, item de menu, datas, alertas e estados.
**Where**: `apps/web/src/features/data-import/pages/data-page.tsx`
**Depends on**: T36
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: REG-02, REG-03, REG-04, REG-05, REG-06, REG-07, REG-11, REG-12

**Done when**:

- [x] REG-02 coberto por teste nomeado com o ID
- [x] REG-03 coberto por teste nomeado com o ID
- [x] REG-04 coberto por teste nomeado com o ID
- [x] REG-05 coberto por teste nomeado com o ID
- [x] REG-06 coberto por teste nomeado com o ID
- [x] REG-07 coberto por teste nomeado com o ID
- [x] REG-11 coberto por teste nomeado com o ID
- [x] REG-12 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): adiciona a tela de dados (RF-ING-09)`

---

### T38: Botão "Atualizar dados"

**What**: Inicia a execução e mostra o andamento e as falhas por fonte.
**Where**: `apps/web/src/features/data-import/components/update-data-button.tsx`
**Depends on**: T37
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: REG-08, REG-09

**Done when**:

- [x] REG-08 coberto por teste nomeado com o ID
- [x] REG-09 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): atualiza dados pela tela`

---

### T39: Instruções de importação

**What**: Passo a passo de 02 §7 com links.
**Where**: `apps/web/src/features/data-import/components/import-instructions.tsx`
**Depends on**: T38
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UPL-01

**Done when**:

- [x] UPL-01 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): mostra as instruções de importação`

---

### T40: Upload com prévia

**What**: Área de soltar, linhas de prévia, remover e confirmar.
**Where**: `apps/web/src/features/data-import/components/upload-zone.tsx`
**Depends on**: T39
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: UPL-02, UPL-04, UPL-05

**Done when**:

- [x] UPL-02 coberto por teste nomeado com o ID
- [x] UPL-04 coberto por teste nomeado com o ID
- [x] UPL-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): envia arquivos com prévia (RF-ING-07)`

---

### T41: Histórico de importações

**What**: Tabela paginada com rolagem lateral própria.
**Where**: `apps/web/src/features/data-import/components/import-history-table.tsx`
**Depends on**: T40
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: REG-10

**Done when**:

- [x] REG-10 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test`

**Tests**: unit
**Gate**: quick

**Commit**: `feat(web): lista o histórico de importações`

---

### T42: E2E do upload

**What**: Envia uma fixture, confirma e vê o resultado no histórico.
**Where**: `apps/e2e/tests/data-import.e2e.ts`
**Depends on**: T41
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: END-05

**Done when**:

- [x] END-05 coberto por teste nomeado com o ID
- [x] Gate passa: `pnpm test && pnpm --filter api test:int && pnpm --filter e2e test`

**Tests**: e2e
**Gate**: full

**Commit**: `test(e2e): cobre o upload na tela de dados`

---

### T43: Documentação e rastreabilidade

**What**: Atualiza README, `07-rastreabilidade.md` e a linha de `02`.
**Where**: `docs/requisitos/07-rastreabilidade.md`
**Depends on**: None (fase anterior concluída)
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: END-03, END-04

**Done when**:

- [x] END-03 cumprido
- [x] END-04 cumprido
- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `docs(docs): registra a entrega da E1`

---

### T44: Prova com as fontes reais

**What**: Script fora da suíte: importa tudo num banco temporário e mede o ITR 2026.
**Where**: `apps/api/scripts/real-import-proof.ts`
**Depends on**: T43
**Reuses**: design.md, Code Reuse Analysis
**Requirement**: END-02, PERF-01

**Done when**:

- [x] END-02 cumprido
- [x] PERF-01 cumprido
- [x] Gate passa: `pnpm verify`

**Tests**: none
**Gate**: build

**Commit**: `test(market-data): adiciona a prova com fontes reais`

---

## Checks

**C1** - The `Cnpj` and `Ticker` value objects SHALL live in `@mf/shared-kernel` and reject malformed values with a `Result` error (FCA-05, AC 7)
Proof: `cd packages/shared-kernel && pnpm exec vitest run src/values/cnpj.spec.ts -t "FCA-05"`

**C2** - The repository SHALL hold reduced real CVM, COTAHIST, Ibovespa and sector fixtures under `apps/api/test/fixtures/`, and no test SHALL use the network (END-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/fixtures.int-spec.ts -t "END-01"`

**C3** - The `market-data` tables SHALL be created by a versioned migration in `prisma/schema/market-data.prisma`, with the prefix `market_data_` (END-06, AC 6)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/market-data-schema.int-spec.ts -t "END-06"`

**C4** - IF a ZIP entry path escapes the target or is absolute THEN the system SHALL reject the file (UPL-09, AC 9)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/files/zip-reader.spec.ts -t "UPL-09"`

**C5** - IF a ZIP exceeds 2 GB uncompressed or an entry exceeds a 200:1 ratio THEN the system SHALL stop reading and reject the file (UPL-10, AC 10)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/files/zip-reader.spec.ts -t "UPL-10"`

**C6** - The system SHALL read CSV and TXT entries as streams, without loading a whole entry into memory (REL-07, AC 7)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/files/latin1-line-reader.spec.ts -t "REL-07"`

**C7** - WHEN a file was downloaded before THEN the request SHALL send the stored `ETag` as `If-None-Match` and `Last-Modified` as `If-Modified-Since` (DL-03, AC 3)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/http/http-downloader.spec.ts -t "DL-03"`

**C8** - The downloader SHALL send `User-Agent: magic-formula/<version>` on every request (DL-05, AC 5)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/http/http-downloader.spec.ts -t "DL-05"`

**C9** - The downloader SHALL wait at least 1 second between requests to the same host (DL-06, AC 6)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/http/http-downloader.spec.ts -t "DL-06"`

**C10** - IF a request times out or returns 5xx THEN the downloader SHALL retry up to 3 times with exponential backoff (DL-07, AC 7)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/http/http-downloader.spec.ts -t "DL-07"`

**C11** - IF a request returns 4xx other than a tolerated 404 THEN the downloader SHALL fail without retrying (DL-08, AC 8)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/http/http-downloader.spec.ts -t "DL-08"`

**C12** - WHEN a document has several versions THEN the system SHALL keep every version with its own `receivedAt` and SHALL mark only the highest as current (STM-04, AC 4)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/policies/statement-version.policy.spec.ts -t "STM-04"`

**C13** - WHEN a later file brings a new version of a stored document THEN the system SHALL mark the new version as current and SHALL keep the previous one (STM-05, AC 5)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/policies/statement-version.policy.spec.ts -t "STM-05"`

**C14** - WHILE no quote exists, WHEN an update runs THEN the system SHALL download the yearly file of the current year (COT-07, AC 7)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/update-planners.spec.ts -t "COT-07"`

**C15** - WHILE quotes exist, WHEN an update runs THEN the system SHALL download the daily file of each weekday after the last stored session, up to the current date (COT-08, AC 8)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/update-planners.spec.ts -t "COT-08"`

**C16** - WHEN the CDI is updated THEN the system SHALL request SGS series 12 in windows of at most 10 years each (BEN-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/update-planners.spec.ts -t "BEN-01"`

**C17** - WHEN the stored points of September 2026 are compounded THEN the result SHALL differ by at most 0.01 percentage point from the official SGS 4391 value of 1.08% (BEN-03, AC 3)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/domain/services/update-planners.spec.ts -t "BEN-03"`

**C18** - WHEN `cad_cia_aberta.csv` is imported THEN the system SHALL store one company for each line with `TP_MERC = BOLSA`, including cancelled ones, with CNPJ, CVM code, names, `SETOR_ATIV`, `SIT` and `SIT_EMISSOR` (CAD-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-company.parser.spec.ts -t "CAD-01"`

**C19** - WHEN a line has `TP_MERC` other than `BOLSA` THEN the system SHALL NOT store it (CAD-02, AC 2)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-company.parser.spec.ts -t "CAD-02"`

**C20** - WHEN the FCA ZIP is imported THEN `WEGE3` SHALL be linked to CNPJ `84.429.695/0001-11` with class ON and segment Novo Mercado (FCA-01, AC 3)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/fca-ticker.parser.spec.ts -t "FCA-01"`

**C21** - WHEN a security has `Data_Fim_Negociacao` filled THEN the system SHALL store its ticker as inactive (FCA-02, AC 4)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/fca-ticker.parser.spec.ts -t "FCA-02"`

**C22** - WHEN a company has several versions in the FCA file THEN the system SHALL use only its highest `Versao` (FCA-03, AC 5)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/fca-ticker.parser.spec.ts -t "FCA-03"`

**C23** - IF `Codigo_Negociacao`, once upper-cased, does not match `^[A-Z][A-Z0-9]{2}[A-Z][0-9]{1,2}B?$` or the security is outside the ON, PN, UNIT and BDR classes THEN the system SHALL skip the line, and only a malformed code on one of those classes SHALL add to the warning count (FCA-04, AC 6)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/fca-ticker.parser.spec.ts -t "FCA-04"`

**C24** - WHEN a ITR or DFP ZIP is imported THEN the system SHALL store each document from the index file with `cnpj`, `referenceDate`, `version`, `receivedAt`, document type and link (STM-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.spec.ts -t "STM-01"`

**C25** - WHEN a statement line has `ESCALA_MOEDA = MIL` THEN the system SHALL store its value multiplied by 1000, as canonical decimal `TEXT`, and WHEN it has `UNIDADE` THEN the system SHALL store it unchanged (STM-02, AC 2)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.spec.ts -t "STM-02"`

**C26** - WHEN the WEG ITR fixture is imported THEN the consolidated line `3.05` from 2026-01-01 to 2026-06-30 with order `ÚLTIMO` SHALL equal `3805395000` (STM-03, AC 3)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.spec.ts -t "STM-03"`

**C27** - The system SHALL store from DRE, BPA and BPP, consolidated and individual, only the accounts `3.05`, `3.11`, `3.11.01`, `1`, `1.01`, `1.01.01`, `1.01.02`, `1.02.03`, `1.02.04`, `2.01`, `2.01.04`, `2.02.01`, `2.03`, `2.03.09` and the sub-accounts of `2.01.05` and `2.02.02` whose description contains "Arrendamento" (STM-06, AC 6)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.spec.ts -t "STM-06"`

**C28** - WHEN a DRE line is imported THEN the system SHALL keep both `ÚLTIMO` and `PENÚLTIMO` with `periodStart` and `periodEnd`, so the quarter and the year-to-date lines stay distinct (STM-07, AC 7)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.spec.ts -t "STM-07"`

**C29** - WHEN a BPA or BPP line has order `PENÚLTIMO` THEN the system SHALL discard it (STM-08, AC 8)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.spec.ts -t "STM-08"`

**C30** - WHEN `composicao_capital` is imported THEN the system SHALL store common and preferred shares, paid-in and treasury, per document version (STM-09, AC 9)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.spec.ts -t "STM-09"`

**C31** - WHEN a DFP ZIP is imported THEN the system SHALL apply the same rules and record the document type as `ANNUAL`, and an ITR as `QUARTERLY` (STM-10, AC 10)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.spec.ts -t "STM-10"`

**C32** - IF a line carries a `MOEDA` other than `REAL` or an unknown `ESCALA_MOEDA` THEN the system SHALL reject the file with a message naming the value and SHALL write nothing (STM-11, AC 11)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.spec.ts -t "STM-11"`

**C33** - IF a CSV lacks an expected column THEN the system SHALL fail with `Layout do arquivo <arquivo> mudou: coluna <coluna> ausente` and SHALL write nothing (REL-04, AC 4)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.spec.ts -t "REL-04"`

**C34** - The parsers SHALL decode CVM, B3 and Ibovespa files as Latin-1 and store accented text correctly in UTF-8 (REL-06, AC 6)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.spec.ts -t "REL-06"`

**C35** - WHEN the reduced `COTAHIST_D27102026.ZIP` fixture is imported THEN WEGE3 on 2026-10-27 SHALL have close `46.16` and volume `1003920441` (COT-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/cotahist.parser.spec.ts -t "COT-01"`

**C36** - The parser SHALL keep only records with `TIPREG = 01`, `TPMERC = 010` and `CODBDI = 02` (COT-02, AC 2)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/cotahist.parser.spec.ts -t "COT-02"`

**C37** - WHEN `FATCOT` is greater than 1 THEN the close SHALL equal `PREULT / FATCOT` (COT-03, AC 3)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/cotahist.parser.spec.ts -t "COT-03"`

**C38** - The system SHALL store close, volume, trade count, quantity, `ESPECI` and ISIN per ticker and session (COT-04, AC 4)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/cotahist.parser.spec.ts -t "COT-04"`

**C39** - WHEN yearly, monthly and daily COTAHIST files are imported THEN the system SHALL accept all three with the same parser (COT-05, AC 5)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/cotahist.parser.spec.ts -t "COT-05"`

**C40** - IF a COTAHIST `01` record does not have 245 characters or a key field is not valid THEN the system SHALL fail with `Layout do arquivo <arquivo> mudou: campo <campo> inválido` and SHALL write nothing (REL-05, AC 5)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/cotahist.parser.spec.ts -t "REL-05"`

**C41** - WHEN the CDI is stored THEN each point SHALL hold the daily rate as a decimal fraction (BEN-02, AC 2)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/bcb/sgs-cdi.translator.spec.ts -t "BEN-02"`

**C42** - WHEN the real `IBOV - 2025` CSV is imported THEN the system SHALL store exactly 250 closes, one per session of that year, and SHALL read `131.147,29` in the April 1st cell as `131147.29` (BEN-04, AC 4)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/ibovespa.parser.spec.ts -t "BEN-04"`

**C43** - The Ibovespa parser SHALL ignore lines whose first cell is not a day from 1 to 31, such as `MÍNIMO` (BEN-05, AC 5)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/ibovespa.parser.spec.ts -t "BEN-05"`

**C44** - IF a cell holds a date that does not exist THEN the system SHALL reject the file with a message naming the day and month (BEN-06, AC 6)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/ibovespa.parser.spec.ts -t "BEN-06"`

**C45** - WHEN the B3 sector ZIP or XLSX is imported THEN the system SHALL store economic sector, subsector, segment, trading name, issuer code and listing segment for each issuer (SET-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/sector-classification.parser.spec.ts -t "SET-01"`

**C46** - WHEN a row leaves sector, subsector or segment blank THEN the system SHALL inherit the value from the previous row (SET-02, AC 2)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/sector-classification.parser.spec.ts -t "SET-02"`

**C47** - WHEN a repeated header row appears inside the sheet THEN the system SHALL skip it (SET-03, AC 3)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/b3/sector-classification.parser.spec.ts -t "SET-03"`

**C48** - IF the file name and the content point to different types THEN the system SHALL reject it with a message naming both (UPL-06, AC 6)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/file-type.detector.spec.ts -t "UPL-06"`

**C49** - IF a ZIP is corrupted, the layout is unknown or the encoding is invalid THEN the system SHALL reject it with a specific pt-BR message and leave the business tables unchanged (UPL-07, AC 7)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/infrastructure/gateways/file-type.detector.spec.ts -t "UPL-07"`

**C50** - WHEN a session already stored is imported again THEN the system SHALL end with one row per ticker and session (COT-06, AC 6)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/market-records.int-spec.ts -t "COT-06"`

**C51** - WHEN benchmark data already stored is imported again THEN the system SHALL end with one point per benchmark and date (BEN-07, AC 7)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/market-records.int-spec.ts -t "BEN-07"`

**C52** - WHEN the file is imported THEN the classification SHALL replace the previous one entirely (SET-04, AC 4)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/market-records.int-spec.ts -t "SET-04"`

**C53** - IF an import fails at any point THEN the system SHALL leave every business table exactly as it was before the import (REL-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "REL-01"`

**C54** - WHEN a file with a SHA-256 already imported successfully is imported again THEN the system SHALL write no business data and SHALL record the import as `SKIPPED` (REL-02, AC 2)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "REL-02"`

**C55** - WHEN a file is imported twice with the hash record removed between runs THEN all business tables SHALL have identical content after both runs (REL-03, AC 3)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "REL-03"`

**C56** - WHEN any import starts or ends THEN the system SHALL write a structured log with file, record count and duration (REL-08, AC 8)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "REL-08"`

**C57** - WHEN any import ends or is skipped THEN the system SHALL record source, file name, SHA-256, date and time, record count, parser version and result (REG-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "REG-01"`

**C58** - WHEN the server responds 304 THEN the system SHALL NOT import the file and SHALL record the source as `NOT_MODIFIED` (DL-04, AC 4)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/source-file-provider.int-spec.ts -t "DL-04"`

**C59** - The system SHALL contact only the hosts listed in `02-fontes-de-dados.md`: `dados.cvm.gov.br`, `bvmf.bmfbovespa.com.br` and `api.bcb.gov.br` (DL-10, AC 10)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/source-file-provider.int-spec.ts -t "DL-10"`

**C60** - IF a daily file returns 404 THEN the system SHALL treat that day as without trading and continue (COT-09, AC 9)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/source-file-provider.int-spec.ts -t "COT-09"`

**C61** - IF one source fails THEN the system SHALL continue with the others and SHALL report that source as failed with a pt-BR message and its upload link (DL-09, AC 9)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/application/use-cases/process-import-run/process-import-run.use-case.spec.ts -t "DL-09"`

**C62** - WHEN a preview has not been confirmed for 24 hours THEN the system SHALL delete its stored file and the preview SHALL no longer be confirmable (UPL-12, AC 12)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/application/use-cases/preview-upload/preview-upload.use-case.spec.ts -t "UPL-12"`

**C63** - WHEN `POST /api/v1/data-imports/updates` is called THEN the system SHALL respond 202 with the run ID and process the cadastre, the FCA, the 6 ITR/DFP files, COTAHIST and CDI in the background (DL-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-updates.int-spec.ts -t "DL-01"`

**C64** - WHILE a run is in progress, WHEN another update is requested THEN the system SHALL respond 409 with code `MARKET_DATA_UPDATE_CONFLICT` (DL-02, AC 2)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-updates.int-spec.ts -t "DL-02"`

**C65** - IF the process restarts during a run THEN the system SHALL mark that run as failed at boot, allowing a new one (DL-11, AC 11)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-updates.int-spec.ts -t "DL-11"`

**C66** - WHEN `POST /api/v1/data-imports/uploads` receives a file THEN the system SHALL detect its type from name and content and SHALL respond with type, covered period, company or ticker count and validation warnings, writing no business data (UPL-03, AC 3)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-uploads.int-spec.ts -t "UPL-03"`

**C67** - IF a file exceeds 600 MB THEN the system SHALL respond 413 (UPL-08, AC 8)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-uploads.int-spec.ts -t "UPL-08"`

**C68** - WHEN the same file is imported by upload and by download on two empty databases THEN all business tables SHALL have identical content (UPL-11, AC 11)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-uploads.int-spec.ts -t "UPL-11"`

**C69** - IF a preview ID is unknown or expired THEN confirmation SHALL respond 404 with code `MARKET_DATA_PREVIEW_NOT_FOUND` (UPL-13, AC 13)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-uploads.int-spec.ts -t "UPL-13"`

**C70** - WHERE the schedule is enabled the system SHALL run quotes at 21:30 on weekdays, CDI at 21:45 daily and CVM files at 06:00 on Saturdays, in `America/Sao_Paulo` (SCH-01, AC 1)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/presentation/jobs/market-data-update.job.spec.ts -t "SCH-01"`

**C71** - WHERE the schedule is enabled, WHEN a date falls within the 15 days after a CVM deadline THEN the system SHALL also run the CVM files at 06:00 that day (SCH-02, AC 2)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/presentation/jobs/market-data-update.job.spec.ts -t "SCH-02"`

**C72** - WHEN `MARKET_DATA_SCHEDULE_ENABLED=false` THEN the system SHALL register no market-data job (SCH-03, AC 3)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/presentation/jobs/market-data-update.job.spec.ts -t "SCH-03"`

**C73** - WHERE a cron env variable is set the system SHALL use its expression instead of the default (SCH-04, AC 4)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/presentation/jobs/market-data-update.job.spec.ts -t "SCH-04"`

**C74** - IF a cron env variable is invalid THEN the application SHALL refuse to boot with a message naming the variable (SCH-05, AC 5)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/presentation/jobs/market-data-update.job.spec.ts -t "SCH-05"`

**C75** - WHILE a run is in progress, WHEN a job fires THEN the system SHALL skip it and log the skip (SCH-06, AC 6)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/presentation/jobs/market-data-update.job.spec.ts -t "SCH-06"`

**C76** - WHEN the user opens `/dados` THEN the screen SHALL show the last session, the last ITR/DFP received and the last cadastre import date in `DD/MM/AAAA` (REG-02, AC 2)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-02"`

**C77** - WHEN the last session is more than 5 weekdays old THEN the screen SHALL show the alert for quotes (REG-03, AC 3)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-03"`

**C78** - WHEN the latest CVM deadline has passed with no statement import completed after it THEN the screen SHALL show the alert for statements (REG-04, AC 4)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-04"`

**C79** - WHEN the database has no data THEN the screen SHALL show an empty state pointing to "Atualizar dados" and upload (REG-05, AC 5)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-05"`

**C80** - WHILE the status is loading the screen SHALL show a skeleton (REG-06, AC 6)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-06"`

**C81** - IF the status request fails THEN the screen SHALL show an error state with a "Tentar novamente" control that repeats the request (REG-07, AC 7)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-07"`

**C82** - The sidebar SHALL include a "Dados" item that opens `/dados` (REG-11, AC 11)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-11"`

**C83** - The screen SHALL work at 360 px wide with no horizontal page scroll, and only the history table SHALL scroll sideways (REG-12, AC 12)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/pages/data-page.test.tsx -t "REG-12"`

**C84** - WHEN the user uses "Atualizar dados" THEN the screen SHALL disable the button, show progress per source until the run ends and refresh the status (REG-08, AC 8)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/components/update-data-button.test.tsx -t "REG-08"`

**C85** - IF an update source fails THEN the screen SHALL show its message and a link to the upload steps (REG-09, AC 9)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/components/update-data-button.test.tsx -t "REG-09"`

**C86** - The `/dados` screen SHALL show the step-by-step from `02 §7` with clickable links that open in a new tab (UPL-01, AC 1)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/components/import-instructions.test.tsx -t "UPL-01"`

**C87** - WHEN the user drops files on the upload area or selects them through its control THEN the screen SHALL send each file and show a preview row for it (UPL-02, AC 2)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/components/upload-zone.test.tsx -t "UPL-02"`

**C88** - WHEN the user uses "Confirmar importação" THEN the system SHALL import the valid files of the preview and the screen SHALL show the result per file (UPL-04, AC 4)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/components/upload-zone.test.tsx -t "UPL-04"`

**C89** - WHEN the user uses "Remover" on a preview row THEN the screen SHALL remove that row and the system SHALL delete the stored upload (UPL-05, AC 5)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/components/upload-zone.test.tsx -t "UPL-05"`

**C90** - The screen SHALL list import history newest first, in pages of 20, with "Anterior" and "Próxima" controls (REG-10, AC 10)
Proof: `cd apps/web && pnpm exec vitest run src/features/data-import/components/import-history-table.test.tsx -t "REG-10"`

**C91** - A Playwright test SHALL cover uploading a fixture on `/dados`, confirming it and seeing the result in the history (END-05, AC 5)
Proof: `cd apps/e2e && pnpm exec playwright test tests/data-import.e2e.ts -g "END-05"`

**C92** - WHEN the E1 ends THEN `07-rastreabilidade.md` SHALL mark RF-ING-01 to 07, 09 and 10 as `Implementado` and the README SHALL explain how to import data (END-03, AC 3)
Proof: `grep -q '| RF-ING-01 | E1 .*Implementado' docs/requisitos/07-rastreabilidade.md && grep -q '| RF-ING-10 | E1 .*Implementado' docs/requisitos/07-rastreabilidade.md && grep -qi 'Atualizar dados' README.md`

**C93** - The line "Usar só `ÚLTIMO`" in `02-fontes-de-dados.md` SHALL be corrected to reflect 03 §2.1 (END-04, AC 4)
Proof: `! grep -q 'Usar só `ÚLTIMO`' docs/requisitos/02-fontes-de-dados.md`

**C94** - WHEN the manual proof runs against the real sources on a temporary database THEN the full import SHALL end without a failed source, and WEGE3 and account 3.05 SHALL hold the DoD values, recorded in `verification.md` (END-02, AC 2)
Proof: walk - `real-import-proof.ts` sem fonte em falha; WEGE3 = 46,16 e conta 3.05 = 3805395000, registrados em `verification.md`

**C95** - WHEN the real 2026 ITR ZIP is imported THEN the system SHALL finish in at most 3 minutes with peak memory of at most 1.5 GB, measured once and recorded in `verification.md` (PERF-01, AC 1)
Proof: walk - ITR 2026 real em até 3 min e até 1,5 GB, medidos com `/usr/bin/time -v` e registrados em `verification.md`

**C96** - WHEN a later file brings a new version of a stored document THEN the system SHALL mark the new version as current and SHALL keep the previous one, proved through the real import path (STM-05, AC 5)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "STM-05"`

**C97** - IF a ZIP is corrupted, the layout is unknown or the encoding is invalid THEN the system SHALL reject it with a specific pt-BR message and leave the business tables unchanged, also when only the CRC-32 or the declared size of an entry disagrees with its real bytes (UPL-07, AC 7)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/files/zip-reader.spec.ts -t "UPL-07"`

**C98** - IF an unexpected failure interrupts a run THEN the system SHALL mark the run as failed so a new update is accepted (DL-12, AC 12)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/modules/market-data/application/use-cases/launch-import-run/launch-import-run.use-case.spec.ts -t "DL-12"`

**C99** - WHEN a newer FCA is imported THEN the system SHALL replace the stored tickers of each company present in the file, and SHALL keep the tickers of companies absent from it (FCA-06, AC 8)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "FCA-06"`

**C100** - IF a redirect changes the protocol or host THEN the downloader SHALL fail without contacting the target (DL-13, AC 13)
Proof: `cd apps/api && pnpm exec vitest run --project unit src/shared/infrastructure/http/http-downloader.spec.ts -t "DL-13"`

**C101** - IF the sector sheet has no issuer rows THEN the system SHALL reject it with a layout message and keep the stored classification (SET-05, AC 5)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "SET-05"`

**C102** - WHEN a daily COTAHIST import fails THEN the system SHALL delete the files downloaded for later days (DL-14, AC 14)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/source-file-provider.int-spec.ts -t "DL-14"`

**C103** - IF the file name exceeds 255 characters or has no usable base name THEN the system SHALL respond 422 and SHALL store nothing (UPL-14, AC 14)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-uploads.int-spec.ts -t "UPL-14"`

**C104** - WHEN the stored points of September 2026 are compounded THEN the result SHALL differ by at most 0.01 percentage point from the official SGS 4391 value of 1.08%, proved on points stored by the real pipeline from the SGS fixture (BEN-03, AC 3)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/import-file.int-spec.ts -t "BEN-03"`

**C105** - WHILE a run is in progress, WHEN another update is requested THEN the system SHALL respond 409 with code `MARKET_DATA_UPDATE_CONFLICT`, also among simultaneous requests, of which exactly one gets 202 (DL-02, AC 2)
Proof: `cd apps/api && pnpm exec vitest run --project int test/integration/data-import-updates.int-spec.ts -t "DL-02"`

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** user: "aprovado", em resposta às tarefas, ao design e à recomendação de 4 workers sequenciais (fases 1–2, 3–4, 5 e 6–8)
**Dispatched:** batches 1–4 (T1–T44) returned; Verifier returned (FAIL, 11 findings); worker de correções em c5f5691
**Walked:** fontes reais em 2026-10-30 (`real-proof.md`): 10 fontes SUCCEEDED em 103 s; repetição toda NOT_MODIFIED em 7 s, com contagens iguais; WEGE3 46.16 e volume 1003920441; WEG 3.05 = 3805395000; ITR 2026 em 11,5 s e pico de 382 MiB. Tela no navegador (Chromium, banco temporário, `DATABASE_URL`/`RAW_DATA_DIR` próprios, `pnpm dev`, `/dados` pelo item "Dados"): estado vazio com link para envio manual; soltos `COTAHIST_D27102026.ZIP`, `cad_cia_aberta.csv` e um `.txt`: prévias com tipo, período e contagem, e o `.txt` rejeitado com mensagem; "Remover" tirou a linha; "Confirmar importação" importou 2 e o histórico mostrou os dois; "Atualizar dados" contra as fontes reais mostrou andamento por fonte até "Importação concluída"; a 360 px, página sem rolagem lateral (360/360), só a tabela rola.
