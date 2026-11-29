# E2 — Universo e indicadores Design

**Spec**: `.specs/features/e2-universo-indicadores/spec.md`
**Status**: Approved

---

## Architecture Overview

Decisão central: **`market-data` entrega fatos point-in-time com nomes de negócio, e `screening` decide.** A escolha da demonstração vigente, o EBIT dos últimos 12 meses e a correção de tickers ficam em `market-data` (ddd.md atribui a ele os fundamentos point-in-time e o `TrailingTwelveMonthsCalculator`). Códigos de conta só existem no ACL de `market-data`. `screening` recebe fatos prontos e aplica fórmulas, parâmetros e filtros U1–U10.

| Abordagem | Acoplamento | Regra do negócio | Veredito |
| --- | --- | --- | --- |
| **Facade com fatos nomeados; regras em `screening`** | Só `index.ts` + adapter | Domínio de cada contexto, testado sem banco | Escolhida |
| `screening` lê as tabelas de `market-data` | Proibido | - | Rejeitada: `architecture.md` proíbe |
| Tudo na facade, inclusive indicadores | Baixo | Núcleo vai para um contexto de suporte | Rejeitada: `screening` é o core |

```mermaid
sequenceDiagram
    participant W as /universo
    participant C as UniverseController
    participant H as GetUniverseHandler
    participant P as ScreeningParametersRepository
    participant A as FundamentalsProvider (adapter)
    participant F as MarketDataFacade
    participant R as PrismaFundamentalsReader
    participant U as UniverseFilter
    W->>C: GET /api/v1/universe?asOf
    C->>H: execute(asOf)
    H->>P: load()
    H->>A: fundamentalsAsOf(asOf, janelas)
    A->>F: fundamentalsAsOf
    F->>R: dados crus até asOf, nomes de negócio
    F-->>A: demonstração vigente, ebitTtm, tickers corrigidos, preços, volumes
    A-->>H: tipos do port (ACL)
    H->>U: candidatos + parâmetros
    U-->>H: elegíveis e excluídas
    H-->>C: UniverseReadModel
    C-->>W: UniverseResponse (contracts)
```

**Onde as regras rodam:** filtros, cálculos, totais e motivos rodam na API, testados no domínio. Na web só ficam regras de tela com teste próprio em `lib/`: o filtro de motivo sobre a lista já recebida, a derivação do preset e a comparação com o padrão enquanto o usuário digita.

---

## Code Reuse Analysis

| Componente | Local | Uso |
| --- | --- | --- |
| `Decimal`, `LocalDate`, `Result`, `DomainError`, `ValueObject`, `Clock` | `@mf/shared-kernel` | Base do domínio |
| `StatementVersionPolicy` | `market-data/domain/policies` | Referência para a seleção de versão |
| `isLeaseAccount` | `gateways/cvm/cvm-account-codes.ts` | Identifica arrendamento no translator |
| `resultToHttp`, `ZodValidationPipe`, Problem Details | `shared/presentation/http` | Erros HTTP |
| `FixedClock`, `createTestApp`, `createTestDatabase`, builders de `market-data` | `apps/api/test` | Testes |
| `apiRequest`, `Table`, `Card`, `Skeleton`, `Alert`, `Tooltip`, `Badge`, `Button`, `Input` | `apps/web/src` | Telas |
| `DisclaimerBanner` no `AppShell` | `apps/web/src/app/layouts` | WEB-10 já vem do layout; os testes provam nas duas rotas |

---

## Components

### `market-data`

- **`CurrentStatementSelector`** (`domain/services`): dado o índice de demonstrações e `asOf`, devolve a demonstração vigente, ou a anterior com linhas, com `hasEmptyCurrentVersion` (AD-006).
- **`TrailingTwelveMonthsCalculator`** (`domain/services`): calcula `ebitTtm` a partir de linhas nomeadas; `Result` com `missing` para o termo que falta.
- **`TickerCompletionPolicy`** (`domain/policies`): aplica correções e completa por prefixo e `ESPECI`.
- **`fca-ticker-corrections.ts`** (`infrastructure/gateways/cvm`): tabela versionada CNPJ → código do emissor (AD-007).
- **`cvm-statement-figures.translator.ts`** (`infrastructure/gateways/cvm`): conta → nome (`currentAssets`, `cash`, `ebit`, `leaseLiabilities`...), somando só folhas de arrendamento.
- **`FundamentalsReader`** (port) e **`PrismaFundamentalsReader`**: leitura em lote até `asOf`.
- **`GetFundamentalsAsOfHandler`** (`application/queries`): monta um `CompanyFundamentals` por CNPJ.
- **`MarketDataFacade`** (exportada em `index.ts`): `fundamentalsAsOf(query)` e `lastSessionAsOf(date)`, com tipos simples (`string` para decimais e datas).

### `screening`

- **`ScreeningParameters`** (VO): valores, padrões, faixas e referências (CFG-01 a 03).
- **`ReturnOnCapitalCalculator`**, **`EarningsYieldCalculator`**: fórmulas de 03 §2.2 e §2.4.
- **`MarketCapCalculator`** + **`ShareScalePolicy`**: 03 §2.3 e AD-005.
- **`LiquidityCalculator`**: liquidez e ticker representativo.
- **`SectorExclusionPolicy`**: B3 × CVM (Strategy, patterns.md).
- **`UniverseCandidateFactory`**: transforma fatos e parâmetros no candidato com indicadores.
- **`*EligibilitySpecification`** (U1–U10) + **`UniverseFilter`**: primeiro motivo, na ordem.
- **`GetUniverseHandler`**, **`GetScreeningParametersHandler`**, **`SaveScreeningParametersUseCase`**, **`RestoreScreeningParametersUseCase`**.
- **`MarketDataFundamentalsAdapter`** (ACL): implementa `FundamentalsProvider`.
- **`UniverseController`**, **`ScreeningParametersController`** + presenters.

### `web`

- **`features/ranking`**: `UniversePage` (container), `EligibleCompaniesTable`, `ExcludedCompaniesTable`, `lib/filter-by-reason.ts`, hooks de query.
- **`features/settings`**: `SettingsPage`, `ScreeningParametersForm`, `lib/market-cap-preset.ts`, `lib/parameter-divergence.ts`, hooks.

---

## Data Models

```prisma
// apps/api/prisma/schema/screening.prisma: uma linha só (id = "current")
model ScreeningParametersRow {
  id                          String  @id
  minDailyLiquidity           String  @map("min_daily_liquidity")
  liquidityWindowSessions     Int     @map("liquidity_window_sessions")
  minMarketCap                String  @map("min_market_cap")
  maxStatementAgeDays         Int     @map("max_statement_age_days")
  recentResultsDays           Int     @map("recent_results_days")
  blockRecentResults          Boolean @map("block_recent_results")
  floorNegativeWorkingCapital Boolean @map("floor_negative_working_capital")
  includeLeasesInDebt         Boolean @map("include_leases_in_debt")
  includeMinorityInterestInEv Boolean @map("include_minority_interest_in_ev")
  maxSessionsWithoutTrade     Int     @map("max_sessions_without_trade")
  excludeJudicialRecovery     Boolean @map("exclude_judicial_recovery")
  excludedSectors             String  @map("excluded_sectors") // JSON: ["FINANCIAL","UTILITIES"]

  @@map("screening_parameters")
}
```

```typescript
// Tipos públicos de market-data (index.ts)
interface CompanyFundamentals {
  cnpj: string; name: string; status: string; issuerStatus?: string;
  cvmSector?: string; b3EconomicSector?: string;
  tickers: readonly { ticker: string; shareClass: 'ON' | 'PN' | 'UNIT' | 'BDR'; isActive: boolean;
    market?: string; specification?: string; lastClose?: string; sessionsSinceLastTrade?: number;
    averageVolume: string; averageQuantity: string }[];
  statement?: { type: 'QUARTERLY' | 'ANNUAL'; referenceDate: string; version: number;
    receivedAt: string; link: string; hasEmptyCurrentVersion: boolean;
    ebitTtm?: string; missingFigures: readonly string[];
    figures: { currentAssets?: string; cash?: string; financialInvestments?: string;
      currentLiabilities?: string; currentLoans?: string; nonCurrentLoans?: string;
      fixedAssets?: string; equity?: string; minorityInterest?: string; leaseLiabilities: string };
    shares?: { commonOutstanding: string; preferredOutstanding: string } };
}
```

Os valores calculados não são guardados na E2. `screening` responde a partir desses fatos em cada leitura.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| `asOf` em formato inválido | `ZodValidationPipe` → 400 | Problem Details |
| `asOf` futuro | `SCREENING_AS_OF_IN_FUTURE` → 422 | Toast e campo mantido |
| Sem cotação até `asOf` | `SCREENING_NO_QUOTES` → 422 | Estado vazio com link para `/dados` |
| Parâmetro fora da faixa | `SCREENING_INVALID_PARAMETERS` → 422; nada é salvo | Mensagem com a faixa |
| Demonstração incompleta | Exclusão `dados_incompletos` com o termo que falta | Lista de excluídas |
| Decimal corrompido na base | `throw` no reader → 500 | Estado de erro com "Tentar novamente" |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| Cálculo lê cerca de 120 mil linhas a cada requisição | `PrismaFundamentalsReader` | Pode passar de 5 s | Só colunas necessárias e `referenceDate` limitada a 1200 dias antes de `asOf`; CHK-03 mede. Os snapshots da E3 eliminam a repetição |
| Tabela de correções fica velha | `fca-ticker-corrections.ts` | Empresa nova com FCA errado sai do universo | O motivo fica visível em `/universo`; incluir um caso é uma linha |
| O limiar 0,03 pode falhar com empresa muito descontada | `ShareScalePolicy` | Valor de mercado 1.000 vezes maior | A marcação fica visível e a conferência RNF-PRE-04 testa uma amostra |
| Desdobramento entre o balanço e a data-base | `MarketCapCalculator` | Valor de mercado desalinhado | Fora do escopo; a conferência mostra a diferença |
| A API não tem coverage configurado | `apps/api/vitest.config.ts:1` | RNF-QUA-01 não seria medido | T35 adiciona `@vitest/coverage-v8` (dev) e o limite de 90% no domínio |
| A lista de excluídas tem cerca de 370 linhas, e `frontend-react.md` pede virtualização acima de 100 | `ExcludedCompaniesTable` | Tela pesada | Paginação no cliente, 50 por página, renderiza menos de 100 linhas sem dependência nova |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Dependências web | `react-hook-form` e `@hookform/resolvers`, previstas na ADR-0001 e em `frontend-react.md`; nenhuma outra | Formulário schema-first |
| Dependências API | Só `@vitest/coverage-v8` (dev) | RNF-QUA-01 |
| Migration | `prisma migrate dev --name screening_parameters` | backend-nestjs.md |
| Correções na leitura | A tabela não altera `market_data_*` | TKR-05: reimportar não apaga nada |
| Janela de quotes | Sessões = datas distintas com cotação ≤ `asOf` | Sem feriados até a E4 |
| Rota | `/universo` em `features/ranking` | Aprovado na spec |
