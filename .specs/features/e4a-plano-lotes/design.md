# E4a — Plano de carteira e lotes Design

**Spec**: `.specs/features/e4a-plano-lotes/spec.md`
**Status**: Approved - 2026-11-16 - user: "approved"

---

## Architecture Overview

A E4a cria o contexto `portfolio` (core) e acrescenta o calendário de feriados ao `market-data` (AD-014). O agregado `PortfolioPlan` guarda os parâmetros, o aceite do termo, os lotes (cada um com a sua recomendação), as posições e os desvios, como manda `ddd.md`. As regras do livro ficam em serviços de domínio puros: `TrancheScheduleFactory` (§4.2), `TrancheSelectionPolicy` (§4.3), `EqualWeightQuantitySizer` (§4.4) e `BusinessDayCalendar` (VO com os feriados).

Duas portas ligam o `portfolio` aos contextos upstream, cada uma com adapter ACL:
- `RankingProvider` → `ScreeningFacade` (nova): calcula ou reaproveita o snapshot no último pregão ≤ uma data e devolve as linhas com ticker, posição final, marcações, preço e pregão do preço, e o parâmetro `blockRecentResults`.
- `HolidayCalendarProvider` → `MarketDataFacade.holidaysBetween(from, to)`: devolve os feriados e os anos que têm algum cadastrado.

A data de um lote **sem recomendação** não é gravada ajustada: o lote guarda a data-base `startDate + i × k meses` (com o dia limitado ao fim do mês) e o ajuste para dia útil acontece na leitura e no momento de gerar a recomendação, quando a data ajustada é gravada. Assim HOL-06 sai sem evento entre contextos: incluir ou remover um feriado muda as datas pendentes na próxima leitura, e as já recomendadas ficam.

```mermaid
sequenceDiagram
    participant W as Web /carteira/lotes/:n
    participant C as TranchesController
    participant U as GenerateTrancheRecommendationUseCase
    participant P as PortfolioPlanRepository
    participant H as HolidayCalendarProvider (ACL → market-data)
    participant R as RankingProvider (ACL → ScreeningFacade)
    participant D as PortfolioPlan (TrancheSelectionPolicy + EqualWeightQuantitySizer)
    W->>C: POST /api/v1/portfolio-plan/tranches/:n/recommendation
    C->>U: execute({ trancheNumber })
    U->>P: findCurrent()
    U->>H: calendarBetween(startDate, +2 anos)
    U->>R: rankingOnOrBefore(min(hoje, data ajustada do lote))
    U->>D: plan.recommendTranche(n, ranking, calendar, hoje)
    U->>P: save(plan) em UnitOfWork
    U-->>C: Result<TrancheView>
    C-->>W: 201 TrancheDto / 409 / 422
```

```mermaid
flowchart LR
    MD[market-data<br/>feriados + cotações] -->|HolidayCalendarProvider| PF[portfolio]
    MD -->|FundamentalsProvider| SC[screening]
    SC -->|RankingProvider<br/>ScreeningFacade| PF
    PF -. eventos E4b .-> RC[review-calendar]
    MD -. dias úteis E4b .-> RC
```

### Abordagens consideradas

| Abordagem | Como | Decisão |
| --------- | ---- | ------- |
| **A. Feriados no `market-data` (escolhida, AD-014)** | Tabela `market_data_b3_holiday`, casos de uso de incluir e remover, facade `holidaysBetween` | Sem ciclo entre contextos; `market-data` já é upstream de todos |
| B. Feriados no `review-calendar` | Como estava em `ddd.md` | `portfolio` dependeria do `review-calendar`, que na E4b reage a eventos do `portfolio`: proibido em `ddd.md` |
| C. Feriados no `portfolio` | O plano guarda os feriados | Calendário de mercado dentro do contexto do plano; `review-calendar` dependeria do `portfolio` |
| **Datas pendentes ajustadas na leitura (escolhida)** | Lote guarda a data-base; o ajuste vale até a recomendação | Atende HOL-06 sem evento; a regra continua no domínio (`Tranche.scheduledDate(calendar)`) |
| Recalcular por evento `holidays-changed` | Listener no `portfolio` | Mais peças e uma janela em que a data guardada fica velha |

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --------- | -------- | ---------- |
| `CalculateRankingUseCase` | `screening/application/use-cases/calculate-ranking/` | A `ScreeningFacade.rankingOnOrBefore` resolve o último pregão pela porta `FundamentalsProvider.lastSessionAsOf` e chama o caso de uso com essa data (SNP-05 reaproveita o snapshot) |
| `RankingSnapshotReader.findById` | `screening/application/ports/ranking-snapshot-reader.port.ts` | A facade lê o snapshot calculado e devolve as linhas com o preço da memória (`memory.prices`, ticker representativo) |
| `MarketDataFacade` | `market-data/market-data.facade.ts` | Ganha `holidaysBetween(from, to)` |
| `LocalDate.plusMonths`, `isWeekday`, `plusDays` | `@mf/shared-kernel` | Datas dos lotes e da venda prevista; `plusMonths` já limita o dia ao fim do mês (conferir no teste de SCH-08) |
| `Decimal`, `Money`, `Result`, `AggregateRoot`, `Entity`, `ValueObject` | `@mf/shared-kernel` | Capital, preço, quantidade e valores; agregado e VOs |
| `UnitOfWork`, `Clock`, `DomainEventPublisher` | `SharedModule` | Transação por caso de uso, hoje, eventos `PurchaseConfirmed` e `DeviationRegistered` |
| Codificação CSV da E3 (BOM, `;`, CRLF, aspas, vírgula decimal, data) | `screening/infrastructure/exporters/csv-ranking.exporter.ts` | Extraída para `shared/infrastructure/files/csv-writer.ts` e usada pelos dois exportadores |
| `LEGAL_DISCLAIMER` | `@mf/contracts` | CSV, PDF e telas |
| `IdGenerator` (uuid) e fakes `SequentialIdGenerator`, `FixedClock`, `InlineUnitOfWork`, `InMemoryDomainEventPublisher` | `screening/infrastructure/adapters/`, `apps/api/test/fakes/` | Mesmo padrão no `portfolio` |
| `DisclaimerBanner`, `PageHeader`, `lib/format.ts`, `api-client.ts` | `apps/web/src/` | Telas novas; `formatQuantity` já existe |
| `ScreeningParametersForm` e página `/configuracoes` | `apps/web/src/features/settings/` | A seção "Feriados B3" entra na mesma página |
| `createTestApp`, `clearMarketDataTables` | `apps/api/test/integration/support/` | Testes de integração do `portfolio` e dos feriados |
| `ranking.e2e.ts` (importação no `beforeAll`) | `apps/e2e/tests/` | Modelo do E2E do fluxo da carteira |

### Integration Points

| System | Integration Method |
| ------ | ------------------ |
| `screening` | Nova `ScreeningFacade` exportada em `index.ts`; o `portfolio` a consome só em `infrastructure/adapters/screening-ranking-provider.adapter.ts` |
| `market-data` | `holidaysBetween` na facade; o `portfolio` consome em `infrastructure/adapters/market-data-holiday-calendar.adapter.ts` |
| Banco | `prisma/schema/portfolio.prisma` (5 tabelas) e `market_data_b3_holiday` em `market-data.prisma`; migração com os feriados de 2026 e 2027 |
| Web | Features `portfolio-plan` (`/carteira`, `/carteira/novo-plano`) e `tranche` (`/carteira/lotes/:n`); seção de feriados em `settings`; item "Carteira" no menu |
| Dependência nova | `pdfkit` (+ `@types/pdfkit` em dev) na API (AD-012) |

---

## Components

### market-data: feriados da B3 (HOL-*)

- **Purpose**: Guardar e editar os feriados e responder quais existem entre duas datas.
- **Location**: `apps/api/src/modules/market-data/`
- **Interfaces**:
  - `domain/model/b3-holiday.entity.ts` - `B3Holiday.create({ date, description }): Result<B3Holiday, HolidayOnWeekendError>` (HOL-05)
  - `domain/repositories/b3-holiday.repository.ts` - `findByDate(date)`, `findBetween(from, to)`, `save(holiday)`, `delete(date)`
  - `application/use-cases/add-b3-holiday/` - `execute({ date, description }): Result<void, HolidayOnWeekendError | HolidayAlreadyExistsError>` (HOL-02, HOL-04)
  - `application/use-cases/remove-b3-holiday/` - `execute({ date }): Result<void, HolidayNotFoundError>` (HOL-03)
  - `application/queries/list-b3-holidays/` - `execute({ year }): readonly B3HolidayReadModel[]` em ordem de data
  - `MarketDataFacade.holidaysBetween(from: string, to: string): Promise<{ dates: string[]; yearsWithHolidays: number[] }>`
  - `presentation/http/b3-holidays.controller.ts` - `GET /api/v1/b3-holidays?year=AAAA`, `POST /api/v1/b3-holidays`, `DELETE /api/v1/b3-holidays/:date`
- **Dependencies**: Prisma, UnitOfWork
- **Reuses**: padrão de repositório e mapper do `market-data`

### screening: facade pública

- **Purpose**: Dar ao `portfolio` o ranking de uma data sem expor o domínio do `screening`.
- **Location**: `apps/api/src/modules/screening/screening.facade.ts` (+ `index.ts`)
- **Interfaces**:
  - `rankingOnOrBefore(date: string): Promise<Result<PublicRanking, NoQuotesError>>` - último pregão ≤ `date`, `CalculateRankingUseCase` com essa data-base, leitura do snapshot
  - `PublicRanking = { snapshotId, asOf, blockRecentResults, companies: { ticker, cnpj, name, finalPosition, markers, price?, priceDate? }[] }` (decimais em `string`)
- **Dependencies**: `CalculateRankingUseCase`, `RankingSnapshotReader`, `FundamentalsProvider`
- **Reuses**: tudo da E3

### portfolio: domínio

- **Purpose**: As regras dos Passos 4 e 5 do livro e dos desvios.
- **Location**: `apps/api/src/modules/portfolio/domain/`
- **Interfaces**:
  - `value-objects/target-portfolio-size.vo.ts` - 20 a 30 (PLN-03)
  - `value-objects/tranche-interval-months.vo.ts` - 2 ou 3
  - `value-objects/plan-settings.vo.ts` - `PlanSettings.create(input, today): Result<PlanSettings, InvalidPlanSettingsError>` reúne PLN-03 a PLN-06 e a regra (L−1)·k ≤ 10 (PLN-04)
  - `value-objects/business-day-calendar.vo.ts` - `nextBusinessDayOnOrAfter(date)`, `isYearCovered(year)` (SCH-09, HOL-07)
  - `value-objects/ranking-for-selection.vo.ts` - linhas do ranking na linguagem do `portfolio` (o adapter traduz)
  - `services/tranche-schedule.factory.ts` - `build(settings): readonly TrancheTemplate[]` com tamanho, capital e data-base (SCH-01 a SCH-08)
  - `services/tranche-selection.policy.ts` - `select({ ranking, activeCnpjs, excludedCnpjs, size }): readonly RankingRow[]` (REC-02, REC-15, DEV-02)
  - `services/equal-weight-quantity.sizer.ts` - `size({ capital, count, price, allowFractionalShares }): { quantity, value }` (REC-03, REC-04, REC-05)
  - `model/portfolio-plan.aggregate.ts` - `create`, `restore`, `scheduledTranches(calendar)`, `recommendTranche`, `regenerateTranche`, `confirmPurchase`, `confirmTrancheAsSuggested`, `editPurchase`, `markNotBought`, `useSubstitute`, `addOffListPurchase`, `canBeDeleted`, `deviationCount`
  - `model/tranche.entity.ts`, `model/position.entity.ts`, `model/deviation.entity.ts`, `value-objects/tranche-recommendation.vo.ts`, `value-objects/recommendation-item.vo.ts`
  - `events/purchase-confirmed.event.ts`, `events/deviation-registered.event.ts`
  - `errors/` - um erro por `code` (`PORTFOLIO_INVALID_SIZE`, `PORTFOLIO_INVALID_COMBINATION`, `PORTFOLIO_PLAN_EXISTS_CONFLICT`, `PORTFOLIO_PLAN_NOT_FOUND`, `PORTFOLIO_PLAN_HAS_PURCHASES_CONFLICT`, `PORTFOLIO_TRANCHE_OUT_OF_ORDER_CONFLICT`, `PORTFOLIO_ALREADY_HELD_CONFLICT`, `PORTFOLIO_TICKER_NOT_IN_RANKING`, `PORTFOLIO_INVALID_PURCHASE`, `PORTFOLIO_ACKNOWLEDGEMENT_REQUIRED`, `PORTFOLIO_RECOMMENDATION_LOCKED_CONFLICT`, `PORTFOLIO_TRANCHE_NOT_FOUND`, `PORTFOLIO_RECOMMENDATION_NOT_FOUND`). `result-to-http.ts` dá 404 a `_NOT_FOUND`, 409 a `_CONFLICT` e 422 ao resto
- **Dependencies**: `@mf/shared-kernel`
- **Reuses**: `LocalDate`, `Decimal`, `Money`

### portfolio: aplicação

- **Purpose**: Orquestrar os casos de uso numa transação cada.
- **Location**: `apps/api/src/modules/portfolio/application/`
- **Interfaces**:
  - `use-cases/create-portfolio-plan/` (PLN-*, SCH-*), `delete-portfolio-plan/` (PLN-12, PLN-13)
  - `use-cases/generate-tranche-recommendation/` (REC-01, REC-11, REC-13)
  - `use-cases/confirm-purchase/`, `confirm-tranche-as-suggested/`, `edit-purchase/` (BUY-*)
  - `use-cases/mark-not-bought/`, `use-substitute/`, `add-off-list-purchase/` (DEV-*)
  - `queries/get-portfolio-plan/` (plano, lotes com datas ajustadas, posições, desvios, aviso de ano sem feriados) e `queries/get-tranche/` (recomendação com total e sobra, aviso de antecipação REC-12)
  - `queries/export-tranche-purchases/` (EXP-*)
  - `ports/ranking-provider.port.ts`, `ports/holiday-calendar-provider.port.ts`, `ports/tranche-purchases-exporter.port.ts`, `ports/portfolio-logger.port.ts`
- **Dependencies**: repositório, portas, `Clock`, `UnitOfWork`, `DomainEventPublisher`
- **Reuses**: padrão `CalculateRankingUseCase`

### portfolio: infraestrutura e apresentação

- **Location**: `infrastructure/persistence/` (repositório Prisma + mapper), `infrastructure/adapters/` (ACLs, uuid, logger), `infrastructure/exporters/` (`csv-tranche-purchases.exporter.ts`, `pdf-tranche-purchases.exporter.ts` com `pdfkit`), `presentation/http/` (`portfolio-plan.controller.ts`, `tranches.controller.ts`, presenters)
- **Rotas HTTP** (um plano só, então singular):
  - `GET|POST|DELETE /api/v1/portfolio-plan`
  - `GET /api/v1/portfolio-plan/tranches/:n`, `POST .../tranches/:n/recommendation`
  - `POST .../tranches/:n/purchases` (confirmação de um item ou fora da lista), `POST .../tranches/:n/purchases/confirm-suggested`, `PUT /api/v1/portfolio-plan/positions/:id`
  - `POST .../tranches/:n/items/:ticker/not-bought`, `POST .../tranches/:n/items/:ticker/substitute`
  - `GET .../tranches/:n/purchases.csv|.pdf`

### web

- `features/portfolio-plan/`: `pages/portfolio-page.tsx` (`/carteira`), `pages/new-plan-page.tsx` (`/carteira/novo-plano`), `components/plan-form.tsx`, `acknowledgement-term.tsx`, `tranche-schedule-table.tsx`, `active-positions-table.tsx`, `plan-summary.tsx`, `delete-plan-dialog.tsx`
- `features/tranche/`: `pages/tranche-page.tsx` (`/carteira/lotes/:n`), `components/recommendation-table.tsx`, `purchase-dialog.tsx`, `off-list-purchase-dialog.tsx`, `deviation-alert.tsx`, `tranche-actions.tsx`
- `features/settings/components/b3-holidays-section.tsx`
- `@mf/contracts/portfolio/*.dto.ts` e `@mf/contracts/market-data/b3-holiday.dto.ts`

---

## Data Models

```prisma
// portfolio.prisma — decimais em TEXT, datas AAAA-MM-DD
model PortfolioPlanRow {          // portfolio_plan (no máximo 1 linha)
  id, totalCapital, targetPortfolioSize Int, trancheIntervalMonths Int, startDate,
  taxRegime, additionalContributionPerReplacement, keepIfStillTopRanked Boolean,
  allowFractionalShares Boolean, acknowledgedAt DateTime, createdAt DateTime
}
model PortfolioTrancheRow {       // portfolio_tranche, @@id([planId, number])
  planId, number Int, baseDate, size Int, capital,
  adjustedDate String?            // gravada quando a recomendação é gerada
  snapshotId String?, rankingAsOf String?, recommendedAt DateTime?
}
model PortfolioRecommendationItemRow { // portfolio_recommendation_item, @@id([planId, trancheNumber, ticker])
  planId, trancheNumber Int, ticker, cnpj, name, finalPosition Int, referencePrice, priceDate,
  suggestedQuantity Int, status String, substituteFor String?, sortOrder Int
}
model PortfolioPositionRow {      // portfolio_position
  id, planId, trancheNumber Int, ticker, cnpj, purchaseDate, quantity Int, averagePrice,
  costs, plannedSaleDate, isOffList Boolean
}
model PortfolioDeviationRow {     // portfolio_deviation
  id, planId, trancheNumber Int, kind String, ticker, occurredAt DateTime
}
// market-data.prisma
model B3HolidayRow { date String @id, description String } // market_data_b3_holiday
```

**Relationships**: tudo pendurado no plano por `planId`, sem FK para outros contextos (`snapshotId` e `cnpj` são referências por ID). Excluir o plano apaga as linhas filhas na mesma transação.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| -------------- | -------- | ----------- |
| Parâmetros inválidos (PLN-03 a PLN-06), compra inválida (BUY-05), feriado em fim de semana (HOL-05) | `Result.err` com `code` → 422 Problem Details | Mensagem em pt-BR no campo |
| Plano já existe (PLN-11), plano com compras (PLN-13), lote fora de ordem (REC-11), já na carteira (BUY-08), feriado repetido (HOL-04), recomendação travada (REC-13) | `Result.err` → 409 | Toast com o `detail` |
| Plano, lote ou recomendação inexistente (EXP-04) | `Result.err` → 404 | Estado vazio na tela |
| Sem cotações (REC-10) | `NoQuotesError` da facade traduzido no ACL para erro do `portfolio` → 422 | Toast "Importe as cotações da B3 antes de gerar a recomendação" |
| Duas compras simultâneas da mesma empresa | Checagem dentro do `UnitOfWork` + chave única (planId, cnpj, ativa) | A segunda recebe 409 |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| ------- | -------------------- | ------ | ---------- |
| `CalculateRankingUseCase.resolveAsOf` aceita uma data-base que não é pregão e grava o snapshot com ela | `screening/application/use-cases/calculate-ranking/calculate-ranking.use-case.ts:112` | Recomendação vinculada a um snapshot de data sem pregão | A facade sempre resolve o último pregão antes de chamar o caso de uso; teste de integração da facade com data de fim de semana |
| Lista de feriados digitada à mão | migração dos feriados | Feriado errado desloca uma data | Valores na spec aprovada; o usuário edita em `/configuracoes` (HOL-02, HOL-03) |
| Codificação CSV duplicada entre contextos | `screening/infrastructure/exporters/csv-ranking.exporter.ts:10-50` | Duas regras de formato divergindo | Extrair para `shared/infrastructure/files/csv-writer.ts` numa tarefa de refatoração própria, com os testes da E3 verdes |
| `pdfkit` com fontes padrão (WinAnsi) | exportador PDF | Caractere fora do WinAnsi vira lixo | Nomes de empresa e textos em pt-BR cabem no WinAnsi; teste com "Ação", "Sobra de caixa" e "R$" extraindo o texto do PDF |
| Teste E2E intermitente `WEB-05 renders Inter` | `apps/e2e/tests/` (Handoff da E2) | Ruído no gate do E2E | Fora do escopo; o E2E novo roda isolado com `-g` |

---

## Tech Decisions (only non-obvious ones)

| Decision | Choice | Rationale |
| -------- | ------ | --------- |
| Rotas no singular `/api/v1/portfolio-plan` | Um plano só na E4 | RF-CAR-08 (vários planos) é E5; muda para `/portfolio-plans/:id` lá |
| Data do lote pendente | Data-base guardada, ajuste na leitura; ajustada gravada na recomendação | HOL-06 sem eventos entre contextos |
| Preço de referência | `memory.prices` do snapshot para o ticker representativo; sem preço → empresa pulada | O snapshot é a fonte única e imutável (RF-CAR-03 CA3) |
| Quantidade | `Int` no banco, inteiro no domínio | Ações são inteiras (Assumptions) |
| Feriados pré-carregados | `INSERT` na migração | Base nova já nasce com 2026 e 2027 |
| Calendário de feriados no `market-data` | AD-014, ADR-0002 | Sem ciclo entre contextos |
