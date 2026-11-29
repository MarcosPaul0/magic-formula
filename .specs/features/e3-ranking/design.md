# E3 — Ranking da Fórmula Mágica Design

**Spec**: `.specs/features/e3-ranking/spec.md`
**Status**: Approved - 2026-11-04 - user: "approved"

---

## Architecture Overview

A E3 acrescenta o ranking ao contexto `screening`, que já calcula o universo. O cálculo reaproveita o pipeline da E2 (fundamentos point-in-time → `UniverseCandidateFactory` → `UniverseFilter`), passa as elegíveis ao `MagicFormulaRanker`, monta a memória de cálculo de cada linha e grava tudo num agregado `RankingSnapshot` imutável. As leituras (snapshot, lista, detalhe, histórico, comparação, exportação) são queries com readers próprios (CQRS leve).

A memória de cálculo precisa de proveniência que hoje não sai do `market-data`: código e descrição de cada conta, os três termos do EBIT LTM com o documento de cada um, e a data do último pregão de cada ticker. A abordagem escolhida estende o read model da facade do `market-data` com esses campos e grava a memória dentro do snapshot.

```mermaid
sequenceDiagram
    participant W as Web /ranking
    participant C as RankingSnapshotsController
    participant U as CalculateRankingUseCase
    participant L as UniverseListingService
    participant F as FundamentalsProvider (ACL → market-data facade)
    participant R as MagicFormulaRanker + CalculationMemoryFactory
    participant H as ContentHasher (port)
    participant S as RankingSnapshotRepository
    W->>C: POST /api/v1/ranking-snapshots {asOf?}
    C->>U: execute(command)
    U->>L: listingAsOf(asOf, parameters)
    L->>F: fundamentalsAsOf (com proveniência)
    U->>R: rank(eligible) + memória por linha
    U->>H: hash(conteúdo canônico)
    U->>S: findByAsOfAndHash
    alt já existe
        S-->>U: snapshot existente → 200
    else novo
        U->>S: save(RankingSnapshot.create(...)) em UnitOfWork → 201
    end
```

### Abordagens consideradas

| Abordagem | Como | Por que não / por que sim |
| --------- | ---- | ------------------------- |
| **A. Proveniência na facade + memória no snapshot (escolhida)** | `market-data` devolve código, descrição, documento e termos do LTM; `screening` monta a memória e grava em JSON na linha do snapshot | Snapshot imutável e auditável mesmo depois de reimportação; uma leitura só no cálculo |
| B. Snapshot só com números; detalhe consulta o `market-data` ao abrir | Nova query na facade por (CNPJ, data de referência, versão) | Uma reimportação muda o que o detalhe de um snapshot antigo mostra; viola RF-RNK-03 |
| C. Snapshot guarda chaves dos documentos e resolve na leitura | Igual a B, com chave estável | Mesmo problema de B e duas consultas entre contextos por detalhe |

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --------- | -------- | ---------- |
| `GetUniverseHandler.listingAsOf` | `screening/application/queries/get-universe/get-universe.handler.ts` | Extrair para `UniverseListingService` (application), usado pelo handler da E2 e pelo cálculo do ranking |
| `UniverseCandidateFactory`, `UniverseFilter`, calculadoras ROC/EY/VM | `screening/domain/services/` | Inalterados no cálculo; a factory passa a carregar a proveniência para a memória |
| `TrailingTwelveMonthsCalculator` | `market-data/domain/services/` | Ganha `calculateWithTerms`, que devolve os termos e a demonstração de cada um; `calculate` passa a delegar |
| `translateStatementFigures` | `market-data/infrastructure/gateways/cvm/cvm-statement-figures.translator.ts` | Passa a preencher `sources` (código, descrição, valor) em cada `StatementFigureLine`; o arrendamento leva uma fonte por subconta |
| `AsOfInFutureError`, `NoQuotesError` | `screening/domain/errors/` | Mesmas regras de data-base (SNP-08, SNP-09) |
| `ScreeningParametersRepository` | `screening/domain/repositories/` | Parâmetros vigentes no momento do cálculo |
| `UnitOfWork`, `Clock`, `DomainEventPublisher` | `@mf/shared-kernel` + `SharedModule` | Transação do snapshot, `createdAt`, evento `RankingCalculated` |
| `ContentFileHasher` (fake) e sha256 da importação | `apps/api/test/fakes/content-file-hasher.ts`, `market-data` | Mesmo padrão de porta de hash, agora para conteúdo do snapshot |
| `exceljs` | dependência já instalada na API | Exportador XLSX |
| `DisclaimerBanner` | `apps/web/src/components/common/` | Já no app shell (LEG-01); o texto vira constante compartilhada com a exportação via `@mf/contracts` |
| Selos de marcação e ícone de resultado recente | `apps/web/src/features/ranking/components/eligible-companies-table.tsx` | Extraídos para `features/ranking/components/company-markers.tsx`, usados no universo, no ranking e no detalhe |
| `formatMoney`, `formatPercent`, `formatDate` | `apps/web/src/lib/format.ts` | WEB-19 |
| `real-universe-proof.ts` | `apps/api/scripts/` | Modelo do novo `real-ranking-proof.ts` (PER-01) |

### Integration Points

| System | Integration Method |
| ------ | ------------------ |
| `market-data` | Facade `fundamentalsAsOf` com campos novos; o ACL `MarketDataFundamentalsAdapter` traduz para `CompanyFacts` |
| Banco | Duas tabelas novas em `prisma/schema/screening.prisma`, migração `ranking_snapshots` |
| Web | Rotas novas em `app/router.tsx`, item "Ranking" na barra lateral |

---

## Components

### market-data: proveniência

- **Purpose**: expor de onde vem cada número, sem vazar códigos CVM para a lógica.
- **Location**: `market-data/domain/value-objects/statement-facts.vo.ts`, `domain/services/trailing-twelve-months.calculator.ts`, `application/read-models/company-fundamentals.read-model.ts`, `application/ports/fundamentals-reader.port.ts`, `infrastructure/persistence/prisma-fundamentals.reader.ts`, `infrastructure/gateways/cvm/cvm-statement-figures.translator.ts`.
- **Interfaces**:
  - `StatementFigureLine.sources: readonly { accountCode: string; description: string; value: Decimal }[]`: texto de exibição; nenhuma regra lê o código.
  - `TrailingTwelveMonthsCalculator.calculateWithTerms(input): Result<{ value: Decimal; terms: readonly EbitTermFacts[] }, MissingEbitTermsError>`, com `EbitTermFacts = { term: 'ebitYtd' | 'ebitAnnual' | 'ebitPreviousYtd'; value; document: StatementDocument; sources }`.
  - `TickerActivity.lastTradeDate: LocalDate`, e `CompanyTickerReadModel.lastTradeDate: string | undefined`.
  - `CompanyStatementReadModel.ebitTerms` e `figureSources: Partial<Record<FigureName, FigureSourceReadModel[]>>`, cada fonte com `accountCode`, `description`, `value` e o documento (`type`, `referenceDate`, `version`, `receivedAt`, `link`).
- **Dependencies**: nenhuma nova.
- **Reuses**: o reader já lê `accountCode` e `description`.

### MagicFormulaRanker (domain service)

- **Purpose**: RNK-01..12.
- **Location**: `screening/domain/services/magic-formula.ranker.ts`.
- **Interfaces**: `MagicFormulaRanker.rank(companies: readonly RankableCompany[]): readonly RankedCompany[]`, com `RankableCompany = { ticker, returnOnCapital: Decimal, earningsYield: Decimal, ebitTtm: Decimal }` (genérico em `T extends RankableCompany` para levar o resto da linha) e `RankedCompany = T & { positions: RankPositions; isTopRanked: boolean; rankingMarkers }`.
- **Constants**: `TOP_RANKED_SIZE = 30` (`// Livro p. 102`), `DECILE_COUNT = 10`.
- **Reuses**: `Decimal.compare`.

### CalculationMemoryFactory (domain service)

- **Purpose**: DET-01..04: monta a memória de uma linha a partir do candidato e das posições.
- **Location**: `screening/domain/services/calculation-memory.factory.ts`, VO `domain/value-objects/calculation-memory.vo.ts`.
- **Interfaces**: `CalculationMemoryFactory.build(candidate: UniverseCandidate, positions: RankPositions): CalculationMemory`, com `accounts`, `prices` (ticker, classe, preço, data, ações em circulação), `steps` (nome, fórmula em texto, valor) e `positions`.

### RankingSnapshot (aggregate)

- **Purpose**: RF-RNK-03; invariantes: posições 1..n contíguas, `algorithmVersion` semver, sem mutação.
- **Location**: `screening/domain/model/ranking-snapshot.aggregate.ts`, `domain/model/ranked-company.entity.ts`, VO `algorithm-version.vo.ts`, evento `domain/events/ranking-calculated.event.ts`, repositório `domain/repositories/ranking-snapshot.repository.ts`.
- **Interfaces**: `RankingSnapshot.create(props): Result<RankingSnapshot, InvalidRankingSnapshotError>` (emite `RankingCalculated`), `restore(props)`, getters só de leitura. `RankingSnapshotRepository.save(snapshot)`, `findByAsOfAndContentHash(asOf, hash)`.
- **Constants**: `CURRENT_ALGORITHM_VERSION = '1.0.0'` (`// RNF-PRE-05`).

### CalculateRankingUseCase (application)

- **Purpose**: SNP-01..15.
- **Location**: `screening/application/use-cases/calculate-ranking/`.
- **Interfaces**: `execute(cmd: { asOf?: LocalDate }): Promise<Result<{ snapshotId: string; isReused: boolean }, AsOfInFutureError | NoQuotesError>>`.
- **Dependencies**: `UniverseListingService`, `ScreeningParametersRepository`, `RankingSnapshotRepository`, `ContentHasher` (port novo), `IdGenerator` (port novo, `randomUUID` no adapter), `Clock`, `UnitOfWork`, `DomainEventPublisher`, `ScreeningLogger` (ganha `rankingCalculated`), `Stopwatch`.
- **Hash**: `RankingContentSerializer` (domain, puro) gera a forma canônica (chaves ordenadas, decimais em `toString()`, sem `id` nem `createdAt`); o `ContentHasher` aplica SHA-256 (`node:crypto` no adapter).

### Queries (application) + readers (infrastructure)

| Query | Reader | Requisitos |
| ----- | ------ | ---------- |
| `ListRankingSnapshotsHandler` | `PrismaRankingSnapshotReader.list()` | SNP-12 |
| `GetRankingSnapshotHandler` (id ou mais recente) | `.findById(id)`, `.findLatest()` | WEB-01, SNP-13 |
| `GetCompanyCalculationHandler` | `.findCompany(snapshotId, ticker)` | DET-05..08 |
| `GetPositionHistoryHandler` | `.positionHistory(ticker)` | HIS-01..03 |
| `CompareRankingSnapshotsHandler` | `.findById` ×2 + domain `RankingSnapshotComparator.compare(from, to)` | CMP-01..07 |
| `ExportRankingHandler` | `.findById` + porta `RankingExporter` (`CsvRankingExporter`, `XlsxRankingExporter` em `infrastructure/exporters/`) | EXP-01..08 |

`RankingSnapshotComparator` fica em `domain/services/` porque entrada, saída e ordem são regra (CMP-02, CMP-03).

### HTTP (presentation)

`RankingSnapshotsController` em `screening/presentation/http/ranking-snapshots.controller.ts`:

| Rota | Resposta |
| ---- | -------- |
| `POST /api/v1/ranking-snapshots` `{ asOf? }` | 201 novo / 200 reaproveitado, `RankingSnapshotDto` |
| `GET /api/v1/ranking-snapshots` | `RankingSnapshotSummaryDto[]` |
| `GET /api/v1/ranking-snapshots/latest` | `RankingSnapshotDto` ou 404 |
| `GET /api/v1/ranking-snapshots/compare?from=&to=` | `RankingComparisonDto` |
| `GET /api/v1/ranking-snapshots/:id` | `RankingSnapshotDto` |
| `GET /api/v1/ranking-snapshots/:id/companies/:ticker` | `CompanyCalculationDto` |
| `GET /api/v1/ranking-snapshots/:id/export?format=csv\|xlsx` | arquivo com `Content-Disposition` |
| `GET /api/v1/ranked-companies/:ticker/history` | `PositionHistoryEntryDto[]` |

Não há `PUT`, `PATCH` nem `DELETE` (SNP-07). Contratos em `packages/contracts/src/screening/ranking-snapshot.dto.ts`, `company-calculation.dto.ts`, `ranking-comparison.dto.ts`; `LEGAL_DISCLAIMER` vai para `packages/contracts/src/common/legal-disclaimer.ts`, consumido pela web e pelos exportadores.

### Web (`features/ranking`)

| Arquivo | Papel |
| ------- | ----- |
| `pages/ranking-page.tsx` | Container: snapshot da query ou o mais recente, seletor, botão de cálculo, estados |
| `components/ranking-header.tsx` | Data-base, versão, tamanho do universo, parâmetros (WEB-06) |
| `components/ranking-table.tsx` | TanStack Table: colunas, selo Top 30, ordenação, busca, paginação (WEB-02..10, 22) |
| `lib/ranking-table-model.ts` | Funções puras de busca sem acento, comparadores e paginação, testadas à parte |
| `components/calculate-ranking-form.tsx` | Data-base + "Calcular ranking" (WEB-12..14) |
| `components/export-buttons.tsx` | Links de download (EXP-01, EXP-02) |
| `pages/company-calculation-page.tsx` + `components/calculation-memory.tsx` + `components/position-history-table.tsx` | DET-*, HIS-* |
| `pages/ranking-comparison-page.tsx` + `components/ranking-comparison.tsx` | CMP-* |
| `components/why-button.tsx` | "Por quê?" com Popover e `BookReference` (EDU-01..03) |
| `components/common/book-reference.tsx` | "Livro, p. N" com tooltip (EDU-02) |

Componentes shadcn a acrescentar pelo CLI: `popover`, `dialog` (se o popover não bastar ao teclado), `pagination` não (paginação já existe no padrão da E2).

---

## Data Models

```prisma
model RankingSnapshotRow {
  id               String @id
  asOf             String @map("as_of")
  algorithmVersion String @map("algorithm_version")
  contentHash      String @map("content_hash")
  parameters       String // JSON canônico dos ScreeningParameters
  universeSize     Int    @map("universe_size")
  createdAt        DateTime @map("created_at")

  @@unique([asOf, contentHash])
  @@index([createdAt])
  @@map("screening_ranking_snapshot")
}

model RankedCompanyRow {
  snapshotId     String @map("snapshot_id")
  finalPosition  Int    @map("final_position")
  ticker         String
  cnpj           String
  name           String
  sector         String?
  returnOnCapital String @map("return_on_capital")
  earningsYield  String @map("earnings_yield")
  rocPosition    Int    @map("roc_position")
  eyPosition     Int    @map("ey_position")
  combinedRank   Int    @map("combined_rank")
  decile         Int
  marketCap      String @map("market_cap")
  liquidity      String
  markers        String // JSON
  isTopRanked    Boolean @map("is_top_ranked")
  memory         String // JSON da CalculationMemory

  snapshot RankingSnapshotRow @relation(fields: [snapshotId], references: [id])

  @@id([snapshotId, finalPosition])
  @@unique([snapshotId, ticker])
  @@index([ticker])
  @@map("screening_ranked_company")
}
```

Marcações do ranking: as da E2 mais `ebit_negativo`. `RankPositions = { rocPosition, eyPosition, combinedRank, finalPosition, decile }` com `number` inteiro: são posições, não dinheiro nem percentual.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| -------------- | -------- | ----------- |
| Data-base futura | `AsOfInFutureError` → 422 | Toast com o `detail` (WEB-14) |
| Sem cotação até a data-base | `NoQuotesError` → 422 | Toast com o `detail` |
| Snapshot inexistente | `RankingSnapshotNotFoundError` (`RANKING_SNAPSHOT_NOT_FOUND`) → 404 | Mensagem de erro com "Tentar novamente" |
| Nenhum snapshot em `/latest` | Mesmo erro → 404 | Estado vazio "Nenhum ranking calculado ainda" (WEB-15) |
| Ticker fora do snapshot | `RankedCompanyNotFoundError` → 404 | "Empresa fora deste ranking" (DET-08) |
| Formato de exportação inválido | Pipe Zod → 400 | Não acontece pela tela |
| Corrida de dois cálculos iguais | `@@unique([asOf, contentHash])`; o adapter trata a violação relendo o existente | Mesmo snapshot, 200 |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| ------- | -------------------- | ------ | ---------- |
| A facade do `market-data` muda de forma | `market-data/application/read-models/company-fundamentals.read-model.ts` | Os testes do adapter e do handler da E2 quebram | Campos só acrescentados; specs do handler e do adapter atualizados na mesma tarefa |
| `GetUniverseHandler` e o cálculo duplicariam o pipeline | `get-universe.handler.ts:92` | Divergência entre universo e ranking | Extração de `UniverseListingService` antes do cálculo, com o spec da E2 verde |
| Tamanho da memória em JSON (~110 linhas × poucas dezenas de contas) | `RankedCompanyRow.memory` | Snapshot de alguns MB no SQLite | Aceitável; medido na prova real |
| Desempenho: universo leva ~1,2 s na base real (E2) | `real-proof.md:32` | Gravar ~110 linhas e hashear acrescenta pouco | `createMany` numa transação; PER-01 mede |
| Teste intermitente `WEB-05 renders Inter` e `data-import` sob carga | Handoff da E2 | Gate falha sem relação com a E3 | Rodar de novo uma vez; se repetir, registrar e não mascarar |
| `ExclusionReason`/marcadores da E2 sem `ebit_negativo` | `universe-candidate.vo.ts:6` | Marcador misturado com os do universo | `RankingMarker = UniverseMarker \| 'ebit_negativo'` só no ranking |

---

## Tech Decisions (only non-obvious ones)

| Decision | Choice | Rationale |
| -------- | ------ | --------- |
| Onde mora a proveniência | `sources` na `StatementFigureLine`, preenchida pela ACL | Códigos CVM continuam só na ACL como dado; nenhuma regra os lê |
| Hash | Serialização canônica no domínio + SHA-256 numa porta | `node:crypto` não pode entrar em `domain`/`application` |
| Decimal → XLSX | `Number(decimal.toString())` só no exportador | Arredondar só na apresentação (clean-code) |
| Busca, ordenação e paginação | TanStack Table com `filterFn` e `sortingFn` vindos de `lib/ranking-table-model.ts` | As regras ficam em funções puras testadas; a tabela só as aplica |
| Facade `ScreeningFacade` | Não criada | Sem consumidor até a E4 (YAGNI) |
