# Domain-Driven Design

## Ubiquitous language

**Code is in English**, and the **interface and documentation are in Portuguese**. **Always** use the terms in this table. Do not invent synonyms (for example, never `Batch` for lote, nor `Score` for pontuação combinada).

| Portuguese (book/UI) | Code | Definition / ref. |
|---|---|---|
| Fórmula Mágica | `MagicFormula` | The book's ranking method (p. 51) |
| Retorno sobre o capital | `ReturnOnCapital` (ROC) | EBIT / tangible capital (p. 123) |
| Rendimento de resultado | `EarningsYield` (EY) | EBIT / EV (p. 124) |
| Capital tangível | `TangibleCapital` | Adjusted net working capital + fixed assets |
| Capital de giro líquido | `NetWorkingCapital` | [03 §2.2](../../docs/requisitos/03-especificacao-dos-calculos.md) |
| Valor da empresa | `EnterpriseValue` (EV) | Market cap + net debt |
| Valor de mercado | `MarketCap` | Σ shares × price per share class |
| Dívida líquida | `NetDebt` | — |
| EBIT dos últimos 12 meses | `ebitTtm` (*trailing twelve months*) | Appears as LTM in the documentation |
| Data-base | `asOf` (`LocalDate`) | Calculation date (point-in-time) |
| Universo | `Universe` | Eligible companies after the filters |
| Motivo de exclusão | `ExclusionReason` | U1–U10 |
| Pontuação combinada | `CombinedRank` | pos_ROC + pos_EY |
| Posição final | `finalPosition` | — |
| Decil | `Decile` | 1–10 |
| Snapshot de ranking | `RankingSnapshot` | Immutable ranking for an as-of date |
| Plano de carteira | `PortfolioPlan` | Parameters + tranches + positions |
| Lote | `Tranche` | 5–7 stocks bought together (p. 103–104) |
| Aniversário do lote | `trancheAnniversary` | +12 months (p. 104, Step 6) |
| Posição | `Position` | Stock held in the portfolio |
| Recomendação | `Recommendation` | Buy, sell or hold suggestion |
| Reposição | `Replacement` | Purchase that replaces a sale |
| Desvio | `Deviation` | The user did not follow the recommendation (p. 109–110) |
| Evento de revisão | `ReviewEvent` | COMPRA_LOTE → `TRANCHE_PURCHASE`, VENDA_REPOSICAO → `SELL_AND_REPLACE`, ATUALIZAR_DADOS → `DATA_REFRESH`, REVISAO_COMPROMISSO → `COMMITMENT_REVIEW`, FIM_HORIZONTE_MINIMO → `MINIMUM_HORIZON_REACHED`, DARF → `TAX_PAYMENT` |
| Regime fiscal | `TaxRegime` (`BR`, `US_DIDACTIC`) | note 43 |
| Demonstração financeira | `FinancialStatement` (ITR → `QUARTERLY`, DFP → `ANNUAL`) | — |
| Data de entrega | `receivedAt` | `DT_RECEB` |
| Cotação | `Quote` | COTAHIST line |
| Importação | `DataImport` | — |

### Specification parameters → code

Specification [03](../../docs/requisitos/03-especificacao-dos-calculos.md) uses Portuguese names. In code, use these names:

| Specification | Code | Specification | Code |
|---|---|---|---|
| `data_base` | `asOf` | `capital_total` | `totalCapital` |
| `liquidez_minima` | `minDailyLiquidity` | `n_acoes_alvo` | `targetPortfolioSize` |
| `janela_liquidez` | `liquidityWindowSessions` | `intervalo_lotes_meses` | `trancheIntervalMonths` |
| `valor_mercado_minimo` | `minMarketCap` | `data_inicio` | `startDate` |
| `idade_max_balanco_dias` | `maxStatementAgeDays` | `aporte_adicional_por_reposicao` | `additionalContributionPerReplacement` |
| `dias_resultado_recente` | `recentResultsDays` | `manter_se_ainda_no_topo` | `keepIfStillTopRanked` |
| `bloquear_resultado_recente` | `blockRecentResults` | `permite_fracionario` | `allowFractionalShares` |
| `cgl_negativo_zero` | `floorNegativeWorkingCapital` | `janela_isencao_dias` | `taxExemptionWindowDays` |
| `incluir_arrendamento_na_divida` | `includeLeasesInDebt` | `excluir_recuperacao_judicial` | `excludeJudicialRecovery` |
| `incluir_minoritarios_no_ev` | `includeMinorityInterestInEv` | `setores_excluidos` | `excludedSectors` |
| `max_dias_sem_negocio` | `maxSessionsWithoutTrade` | `custo_transacao_bps` | `transactionCostBps` |

## Bounded contexts

| Context | Type | Responsibility | Requirements |
|---|---|---|---|
| `market-data` | Supporting | CVM/B3/BCB ingestion and normalization, companies, tickers, statements, quotes, benchmarks, import history, B3 holidays ([ADR-0002](../../docs/adr/0002-feriados-b3-no-market-data.md)). Provides **point-in-time fundamentals** and **B3 business days** | RF-ING-*, RF-CFG-02, RNF-CON-*, RNF-PRE-03 |
| `screening` | **Core** | Universe, indicators (ROC, EY), ranking, snapshots, screening parameters | RF-UNI-*, RF-IND-*, RF-RNK-*, RF-ALT-* |
| `portfolio` | **Core** | Plan, tranche schedule, recommendations, confirmed purchases and sales, positions, deviations, tax exemption | RF-CAR-* |
| `review-calendar` | Supporting | Review events, next action, refresh windows. Reads B3 business days from `market-data` | RF-REV-* |
| `performance` | Supporting | TWR, XIRR, benchmarks with the same cash flow, adherence | RF-ACO-*, RF-EDU-03 |
| `backtesting` | Supporting | Historical simulation and decile study | RF-BKT-* |
| `notifications` | Generic | In-app and e-mail notifications, `.ics` export | RF-REV-04, RF-EXP-03 |
| `identity` | Generic | Optional authentication (E5) | RNF-SEG-02 |

### Context map

```
                 ┌──────────────┐  FundamentalsProvider (ACL)  ┌──────────────┐
                 │ market-data  │ ───────────────────────────► │  screening   │
                 │  (upstream)  │                              │    (core)    │
                 └──────┬───────┘                              └──────┬───────┘
          PriceProvider │ BenchmarkProvider              RankingProvider │ (ACL)
                        ▼                                             ▼
                 ┌──────────────┐  PurchaseConfirmed / PositionSold   ┌──────────────┐
                 │ performance  │ ◄────────────────────────────────── │  portfolio   │
                 └──────────────┘                                     │    (core)    │
                                                                      └──────┬───────┘
                         TrancheScheduled, PurchaseConfirmed, PositionSold   │ events
                                                                             ▼
   ┌──────────────┐   ReviewEventDue                              ┌────────────────┐
   │notifications │ ◄──────────────────────────────────────────── │review-calendar │
   └──────────────┘                                               └────────────────┘
   backtesting ──► screening (facade: calculateRanking without persisting) + market-data (prices)
   market-data ──► portfolio, review-calendar (HolidayCalendarProvider: B3 business days, ADR-0002)
```

- **Upstream/downstream:** `market-data` is upstream of everything. `screening` is upstream of `portfolio` and `backtesting`.
- Every synchronous dependency becomes a **port in the consumer** and an **adapter** that calls the supplier's `index.ts`. That adapter does the translation (ACL).
- Event flow is one-way. A context **never** reacts to events from a context that depends on it.

## Aggregates

| Context | Aggregate (root) | Internal entities / VOs | Main invariants |
|---|---|---|---|
| market-data | `Company` | `TickerListing`, `Cnpj`, `Sector` | A CNPJ has at most one active record |
| market-data | `FinancialStatement` | `StatementLine`, `ShareCount`, `ReportingPeriod` | One version per `(cnpj, referenceDate, version)` and values normalized in R$ |
| market-data | `DataImport` | `ImportFile`, `ImportStatus` | Atomic import, idempotent by hash |
| screening | `RankingSnapshot` | `RankedCompany`, `ExcludedCompany`, `ScreeningParameters`, `AlgorithmVersion` | **Immutable** once created. Contiguous positions 1..n and deterministic order |
| portfolio | `PortfolioPlan` | `Tranche`, `Position`, `Recommendation`, `Deviation`, `PlanSettings` (N, k, capital, `TaxRegime`) | 20 ≤ N ≤ 30; 5 ≤ tranche size ≤ 7; (L−1)·k ≤ 10; no duplicate company among active positions; planned sale = purchase + 12 months |
| review-calendar | `ReviewCalendar` (per plan) | `ReviewEvent`, `BusinessDayCalendar` | Events always on a B3 business day, with no duplicate type and date per reference |
| performance | — (read side) | `CashFlow`, `ReturnSeries` | — |
| backtesting | `BacktestRun` | `BacktestParameters`, `BacktestResult` | No data with `receivedAt > simulated date` |
| identity | `User` | `PasswordHash` | — |

Aggregate rules:
1. **Modify one aggregate per transaction.** Changes to other aggregates are made through events.
2. Reference other aggregates **by ID** (`CompanyId`, `RankingSnapshotId`), never by object.
3. Use a private constructor with a static *factory*:
   - `create(...)` validates the invariants and returns `Result`;
   - `restore(...)` is for rehydration by the mapper and emits no events.
4. Do not expose setters. Methods are named after business intent: `plan.confirmPurchase(...)`, `plan.rollOverTranche(...)`, `plan.registerDeviation(...)`.
5. Internal collections are exposed as `ReadonlyArray`.

## Value Objects

- They are immutable, compared by value and validated on creation (`Percentage.create(x): Result<Percentage, InvalidPercentageError>`).
- **Every number with business meaning is a VO**: `Money`, `Percentage`, `ReturnOnCapital`, `EarningsYield`, `TargetPortfolioSize`, `TrancheSize`, `ReviewIntervalMonths`, `Decile`. Never use a bare `number` for these quantities (avoids *primitive obsession*).
- Financial arithmetic is done **only** with the shared-kernel `Decimal`. Using `number` is only allowed in backtest statistics (RNF-PRE-01).

## Domain services and policies

Use a domain service when the rule involves more than one aggregate or does not naturally belong to any:

| Context | Service / policy | Book rule |
|---|---|---|
| market-data | `TrailingTwelveMonthsCalculator` | LTM EBIT (note 48) |
| screening | `UniverseFilter` + `*EligibilitySpecification` (U1–U10) | p. 105, note 48 |
| screening | `ReturnOnCapitalCalculator`, `EarningsYieldCalculator` | p. 123–124 |
| screening | `MagicFormulaRanker` | p. 51–52 |
| screening | `RoaPeRanker` (alternative mode) | p. 105 |
| portfolio | `TrancheScheduleFactory` | p. 103–104 |
| portfolio | `TrancheSelectionPolicy` | p. 104, p. 109–110 |
| portfolio | `EqualWeightQuantitySizer` | [03 §4.4](../../docs/requisitos/03-especificacao-dos-calculos.md) |
| portfolio | `RollOverPolicy` (sell or keep) | p. 104 (Step 6) |
| portfolio | `TaxExemptionSplitAdvisor` | note 43 |
| review-calendar | `ReviewEventPlanner`, `DataRefreshWindowPolicy` | p. 104, CVM deadlines |
| performance | `TimeWeightedReturnCalculator`, `XirrCalculator`, `BenchmarkReplicator` | p. 79–80, p. 111 |

## Domain events

- They are named in the past tense, such as `RankingCalculated`, `TrancheScheduled`, `PurchaseConfirmed`, `PositionSold`, `PositionRolledOver`, `DeviationRegistered`, `ReviewEventDue` and `DataImportCompleted`.
- The aggregate records the event (`this.addEvent(...)`), and the use case publishes `aggregate.pullEvents()` **after the commit**.
- The payload is serializable: IDs and primitive or string values, never entities.
- Handlers live in `application/event-handlers` of the **consumer** context and must be idempotent.

## Repositories

- The **interface** lives in `domain/repositories` and works only with aggregates and IDs, in domain language (`findActiveByCompany`, not `findWhere`).
- The **implementation** lives in `infrastructure/persistence`, with Prisma and a mapper. It contains no business rules.
- Screen queries use *readers* on the read side (light CQRS), not repositories.
