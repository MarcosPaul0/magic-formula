# 06 — Etapas de Implementação

O trabalho está dividido em 8 etapas incrementais. Cada etapa entrega algo **utilizável** e só começa quando a anterior cumpre sua **definição de pronto (DoD)**. As etapas E0–E4 formam o **MVP**: ranking e carteira recomendada com calendário de revisão.

```
E0 Fundação ─► E1 Dados ─► E2 Indicadores/Universo ─► E3 Ranking ─► E4 Carteira + Revisão  ══ MVP
                                                                        │
                                                                        ├─► E5 Acompanhamento
                                                                        ├─► E6 Backtest
                                                                        └─► E7 Extras (modo alternativo, fonte externa)
```

---

## E0 — Fundação do projeto

**Objetivo:** esqueleto executável, padrões de código e CI.

| Entregável | Requisitos |
|---|---|
| Monorepo pnpm + Turborepo: `apps/api` (NestJS), `apps/web` (Vite + React + shadcn/ui), `apps/e2e`, `packages/{shared-kernel,contracts,tsconfig,eslint-config}` | RNF-MAN-06, RNF-MAN-02 |
| `@mf/shared-kernel` com `Entity`, `AggregateRoot`, `ValueObject`, `Result`, `Decimal`, `Money`, `Percentage`, `LocalDate` e `Clock`, todos com testes | RNF-MAN-01, RNF-PRE-01 |
| `SharedModule` da API (Prisma, UnitOfWork, Clock, publisher de eventos, filtro Problem Details, pipe Zod) e `GET /api/health` | RNF-MAN-01 |
| Prisma + SQLite com schema multiarquivo e migração inicial | RNF-MAN-03, RNF-CUS-02 |
| Tema shadcn gerado a partir de `DESIGN-coinbase.md` e app shell com `DisclaimerBanner` | RNF-USA-02, RNF-LEG-01 |
| `.dependency-cruiser.cjs` com as regras de camadas e de contextos | RNF-MAN-01 |
| ESLint, Prettier, husky, lint-staged e commitlint | RNF-MAN-07 |
| `docker/Dockerfile` + `docker-compose.yml` e instruções de execução local | RNF-POR-01, RNF-CUS-02 |
| CI com lint, typecheck, test, build e depcruise | RNF-QUA-04 |
| `.gitignore` incluindo `docs/magic-formula.pdf`, `.env` e `data/` | RNF-LEG-04, RNF-SEG-04 |
| Aplicar o [ADR-0001](../adr/0001-stack-tecnologica.md): fixar versões no `pnpm-lock.yaml` | RNF-MAN-02 |

**DoD:** `pnpm dev` e `docker compose up` sobem a API (`GET /api/health` = 200) e a web, com o app shell vazio no tema do design system. A CI passa, e `pnpm depcruise` falha de propósito num teste com um import proibido (domínio → Nest).

---

## E1 — Ingestão de dados

**Objetivo:** ter na base local, a partir de fontes gratuitas, todos os dados necessários para o ranking.

| Entregável | Requisitos |
|---|---|
| Cliente de download CVM (ITR, DFP, cadastro, FCA) com download condicional | RF-ING-01, RF-ING-02, RF-ING-03, RNF-LEG-03, RNF-CON-04 |
| Parser COTAHIST (anual, mensal e diário) | RF-ING-04, RNF-POR-02 |
| Cliente BCB SGS (CDI) | RF-ING-05 |
| Importador do CSV do Ibovespa | RF-ING-06 |
| Tela de upload manual com links e prévia | RF-ING-07, RNF-SEG-03 |
| Registro de importações e tela "Dados" | RF-ING-09 |
| Agendador de atualizações | RF-ING-10 |
| Fixtures reduzidas para testes | RNF-QUA-03 |

**Modelo de dados mínimo** (`prisma/schema/market-data.prisma`, tabelas com prefixo `market_data_`): `company`, `ticker_listing`, `financial_statement` (ITR/DFP, versão, `reference_date`, `received_at`, link), `statement_line` (código de conta, descrição, valor em `TEXT`, período início/fim, ordem), `share_count`, `daily_quote`, `benchmark_point` (IBOV, CDI), `data_import`.

**DoD:**
- A importação completa (2 anos de ITR e DFP, cadastro, FCA, COTAHIST do ano) termina sem erro.
- WEGE3 de 27/10/2026 = R$ 46,16 na base.
- A conta 3.05 da WEG no 2T2026 = R$ 3.805.395 mil.
- O upload manual do mesmo arquivo gera uma base idêntica.
- RNF-CON-01, 02 e 03 cobertos por testes.

---

## E2 — Universo e indicadores

**Objetivo:** calcular ROC, EY e o universo filtrado para qualquer data-base, com memória de cálculo.

| Entregável | Requisitos |
|---|---|
| Funções puras: EBIT LTM, CGL, capital tangível, ROC, VM, DL, EV, EY | RF-IND-01 a RF-IND-04, RNF-PRE-01 |
| Filtros U1–U10 com motivo de exclusão | RF-UNI-01 a RF-UNI-05 |
| Configuração de parâmetros com padrões e referências | RF-CFG-01 |
| Testes de referência e de point-in-time | RNF-QUA-01, RNF-QUA-02, RNF-PRE-03 |
| Conferência manual de 10 empresas contra a CVM e a B3 | RNF-PRE-04 |

**DoD:** para a data-base atual, o sistema produz a lista de empresas elegíveis e excluídas. Os testes de referência passam, a cobertura do domínio é ≥ 90% e o relatório de conferência das 10 empresas está anexado ao PR.

---

## E3 — Ranking da Fórmula Mágica

**Objetivo:** ranking navegável, auditável e exportável (primeira versão útil para o usuário).

| Entregável | Requisitos |
|---|---|
| Algoritmo de ranking com desempates | RF-RNK-01, RNF-PRE-02 |
| Tela de ranking com Top 30 destacado | RF-RNK-02, RNF-USA-01 a 04 |
| Snapshots e comparação entre datas | RF-RNK-03, RF-RNK-04, RNF-PRE-05 |
| Detalhe da empresa com memória de cálculo | RF-IND-05 |
| Exportação CSV e XLSX | RF-EXP-01 |
| Tooltips educativos com páginas do livro e aviso legal | RF-EDU-01, RF-EDU-04, RNF-LEG-01 |

**DoD:** o usuário importa os dados, abre "Ranking", vê as 30 primeiras com ROC e EY, abre a memória de cálculo de qualquer empresa e exporta o resultado. O ranking é calculado em ≤ 5 s (RNF-DES-01).

---

## E4 — Recomendação de carteira e calendário de revisão (núcleo do produto)

**Objetivo:** transformar o ranking em um **plano de execução** que segue os Passos 4 a 7 do livro (p. 104), com datas de compra, venda e revisão.

| Entregável | Requisitos |
|---|---|
| Criação de plano e termo de ciência | RF-CAR-01, RF-EDU-02 |
| Cronograma de lotes | RF-CAR-02 |
| Recomendação do lote (seleção e quantidades) | RF-CAR-03 |
| Confirmação de compras executadas | RF-CAR-04 |
| Vendas, "manter" e reposições no aniversário | RF-CAR-05 |
| Sugestão de repartição para a isenção de R$ 20 mil | RF-CAR-06 |
| Registro de desvios | RF-CAR-07 |
| Calendário: geração, próxima ação, lembretes e notificações | RF-REV-01 a RF-REV-06, RF-CFG-02 |
| Exportação da lista de compras e do `.ics` | RF-EXP-02, RF-EXP-03 |

**Fluxo principal (RNF-USA-05):**
1. **Início**: o card "Próxima ação: Comprar Lote 2 em 15/01/2027 (faltam 12 dias)".
2. **Recomendação do lote**: 6 ações, quantidades e valores, com os botões "Exportar" e "Confirmar compras".
3. **Confirmação**: preços e quantidades executados. O calendário se atualiza com as vendas previstas para 15/01/2028.

**DoD:**
- Os cenários de aceite de RF-CAR-02 (CA1 e CA2) passam.
- Uma simulação de 24 meses com datas fictícias (teste de integração com relógio controlado) gera os 5 lotes, as 5 vendas e reposições e os eventos de atualização nas datas corretas, mantendo sempre de 20 a 30 posições depois do primeiro ano.
- O fluxo principal é coberto por um teste E2E com Playwright.

> **Marco: MVP concluído.** O usuário consegue seguir integralmente a estratégia do livro na B3 usando apenas o sistema e fontes gratuitas.

---

## E5 — Acompanhamento da carteira

**Objetivo:** medir resultado e aderência sem incentivar o *overtrading*.

| Entregável | Requisitos |
|---|---|
| Posições ativas e encerradas | RF-ACO-01 |
| Proventos e eventos corporativos | RF-ACO-02 |
| TWR, XIRR e benchmarks Ibovespa e CDI | RF-ACO-03 |
| Aderência ao plano | RF-ACO-04 |
| Alertas de período ruim | RF-EDU-03 |
| Backup e restauração, múltiplos planos | RF-EXP-04, RNF-CON-05, RF-CAR-08 |
| Autenticação opcional para acesso em rede | RNF-SEG-02 |

**DoD:** com uma carteira de exemplo de 18 meses, os retornos batem com uma planilha de referência (tolerância de 0,01 p.p.), e o painel mostra separadamente "vs. Ibovespa" e "vs. CDI".

---

## E6 — Backtest e estudo por decis

**Objetivo:** validar a estratégia na B3 com dados históricos *point-in-time*, replicando as análises do livro (Tabelas 6.1, 7.2 e A.2).

| Entregável | Requisitos |
|---|---|
| Carga histórica (DFP/ITR desde 2011 e COTAHIST desde 2011) | RF-ING-01, RF-ING-04 |
| Motor de backtest nos modos "livro" e "plano do usuário" | RF-BKT-01, RNF-PRE-03 |
| Ajuste de eventos corporativos | RF-BKT-02 |
| Estudo por decis | RF-BKT-03 |
| Relatório | RF-BKT-04, RNF-DES-03 |

> As demonstrações padronizadas da CVM em formato aberto começam em 2010 ou 2011. Por isso, o backtest é limitado a cerca de 15 anos.

**DoD:** o teste de vazamento passa. O relatório de 2012 até hoje é gerado em ≤ 2 min, com tabela anual, decis e métricas de risco, e as limitações são exibidas de forma clara.

---

## E7 — Extras

**Objetivo:** funcionalidades opcionais.

| Entregável | Requisitos |
|---|---|
| Modo alternativo ROA + P/L e comparação | RF-ALT-01, RF-ALT-02 |
| Upload de CSV genérico (Fundamentus / Status Invest) | RF-ING-08 |

**DoD:** os modos ficam claramente separados do ranking oficial, e cada um tem testes com uma fixture.

---

## Resumo de esforço (estimativa indicativa)

| Etapa | Complexidade | Estimativa (1 dev) |
|---|---|---|
| E0 | Baixa | 2–3 dias |
| E1 | Alta (parsers, volume de dados) | 1,5–2 semanas |
| E2 | Alta (regras contábeis) | 1,5–2 semanas |
| E3 | Média | 1 semana |
| E4 | Alta (estado temporal, calendário) | 2 semanas |
| E5 | Média | 1–1,5 semana |
| E6 | Alta | 2 semanas |
| E7 | Baixa | 3–5 dias |
