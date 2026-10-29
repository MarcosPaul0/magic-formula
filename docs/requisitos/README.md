# Documento de Requisitos — Sistema "Fórmula Mágica B3"

Sistema que aplica a metodologia do livro **_A Fórmula Mágica de Joel Greenblatt para Bater o Mercado de Ações_** (Joel Greenblatt, título original *The Little Book That Beats the Market*) às empresas listadas na **B3**. Ele classifica as empresas, recomenda uma carteira com as mais bem ranqueadas e gera um **calendário de compras, vendas e revisões** conforme as instruções do livro.

> Fonte de referência: [`docs/magic-formula.pdf`](../magic-formula.pdf) (edição brasileira, 149 páginas).

## Estrutura do documento

| Arquivo | Conteúdo |
|---|---|
| [01-metodologia-do-livro.md](01-metodologia-do-livro.md) | Resumo da metodologia do livro com citações de página, que fundamenta cada requisito |
| [02-fontes-de-dados.md](02-fontes-de-dados.md) | Fontes **gratuitas** (CVM, B3, Banco Central), links de download, layouts dos arquivos e procedimento de upload manual |
| [03-especificacao-dos-calculos.md](03-especificacao-dos-calculos.md) | Fórmulas exatas, mapeamento de contas contábeis da CVM, filtros de universo, ranking e algoritmo da carteira |
| [04-requisitos-funcionais.md](04-requisitos-funcionais.md) | Requisitos funcionais (RF), com critérios de aceite e referência ao livro |
| [05-requisitos-nao-funcionais.md](05-requisitos-nao-funcionais.md) | Requisitos não funcionais (RNF) |
| [06-etapas-de-implementacao.md](06-etapas-de-implementacao.md) | Divisão em etapas, entregáveis e definição de pronto de cada etapa |
| [07-rastreabilidade.md](07-rastreabilidade.md) | Matriz que liga cada requisito à página do livro |

## Objetivo do sistema

1. **Classificar** as empresas da B3 pelos dois indicadores do livro: Retorno sobre o Capital (ROC) e Rendimento de Resultado (*Earnings Yield*, EY).
2. **Recomendar uma carteira** de 20 a 30 ações entre as mais bem classificadas.
3. **Planejar a execução** no tempo: compras em lotes de 5 a 7 ações a cada 2 ou 3 meses, permanência de 1 ano por ação e substituição no aniversário de cada lote.
4. **Lembrar o usuário** das datas de compra, venda e revisão, e acompanhar o desempenho em relação ao Ibovespa e ao CDI.
5. **Educar e reforçar a disciplina** de longo prazo (no mínimo 3 a 5 anos), que o livro aponta como o fator decisivo para o sucesso da estratégia.

## Escopo

**Dentro do escopo**
- Ingestão de dados públicos e gratuitos: demonstrações financeiras da CVM, cotações da B3 e séries do Banco Central.
- Upload manual dos mesmos arquivos quando o download automático falhar.
- Cálculo dos indicadores, filtros de universo e ranking.
- Recomendação de carteira, cronograma de lotes e calendário de revisões.
- Registro das operações que o usuário de fato executou e acompanhamento de desempenho.
- Backtest histórico e estudo por decis (etapa posterior).

**Fora do escopo**
- Execução de ordens em corretoras (o sistema **não** compra nem vende ações).
- Gestão de recursos de terceiros ou recomendação personalizada regulada (veja RNF-LEG-01).
- Análise qualitativa individual de empresas. O livro desaconselha descartar empresas da lista por "intuição" (p. 109–110).
- Venda a descoberto ou estratégias *long/short*, que o livro mostra que levariam à falência (p. 117–118).

## Convenções

- **IDs de requisito**: `RF-<MÓDULO>-<NN>` (funcional) e `RNF-<CATEGORIA>-<NN>` (não funcional).
- **Prioridade (MoSCoW)**: **M** = Must (obrigatório), **S** = Should (desejável), **C** = Could (opcional).
- **Etapa**: `E0`…`E7`, conforme [06-etapas-de-implementacao.md](06-etapas-de-implementacao.md).
- **Referência ao livro**: `p. N` indica a **página do arquivo PDF** `docs/magic-formula.pdf`. O PDF foi gerado a partir de um e-book e não traz numeração impressa, por isso a página do PDF é a referência estável. `nota N` indica a nota de rodapé numerada, que fica reunida nas páginas 135–149.
- Itens marcados **[Adaptação B3]** não estão no livro. São decisões de projeto necessárias para levar a metodologia ao mercado brasileiro e trazem a justificativa ao lado.
- Os verbos **deve**, **deveria** e **pode** correspondem às prioridades M, S e C.

## Premissas e decisões de projeto

| # | Decisão | Justificativa |
|---|---|---|
| D1 | A fonte primária de dados contábeis é o **Portal de Dados Abertos da CVM** (DFP/ITR) | Fonte oficial, gratuita, sem limite de uso, com todas as companhias abertas e data de entrega (`DT_RECEB`), o que permite backtest sem viés de antecipação (veja nota 10, p. 139) |
| D2 | A fonte primária de preços e liquidez é a **Série Histórica de Cotações (COTAHIST) da B3** | Arquivo oficial e gratuito, com preço de fechamento e volume financeiro diário |
| D3 | Os benchmarks são o **Ibovespa** (mercado) e o **CDI** (renda fixa sem risco) | O livro compara com a média do mercado e com títulos do governo (p. 24–26, p. 53). O CDI vem da API gratuita do Banco Central |
| D4 | **Monorepo TypeScript** (pnpm + Turborepo) com back-end **NestJS** (Prisma + SQLite) e front-end **Vite + React + shadcn/ui**, organizado em **Clean Architecture + DDD**. Detalhes em [ADR-0001](../adr/0001-stack-tecnologica.md) e [`AGENTS.md`](../../AGENTS.md) | Uma só linguagem, contratos Zod compartilhados entre API e web, domínio isolado e testável e custo zero. O front-end segue o design system em `.claude/skills/design-system/DESIGN-coinbase.md` |
| D5 | O sistema é uma ferramenta **educacional e de apoio à decisão** do próprio usuário | Evita caracterizar atividade regulada de analista ou consultor (Resoluções CVM 19 e 20) |
| D6 | Tamanho padrão da carteira: **30 ações** (configurável de 20 a 30) | O estudo do livro usou cerca de 30 ações (p. 50, p. 58, p. 102) |

## Glossário

| Termo | Definição |
|---|---|
| **EBIT** | Lucro antes de juros e impostos. Na CVM corresponde à conta `3.05 – Resultado Antes do Resultado Financeiro e dos Tributos` |
| **LTM** | *Last Twelve Months*: soma dos últimos 4 trimestres (nota 48, p. 148) |
| **ROC** | Retorno sobre o capital tangível: EBIT / (capital de giro líquido + ativo fixo líquido) (p. 123) |
| **EY** | *Earnings Yield* ou rendimento de resultado: EBIT / EV (p. 124) |
| **EV** | *Enterprise Value*: valor de mercado + dívida líquida remunerada (p. 124) |
| **Ranking combinado** | Soma da posição no ranking de ROC com a posição no ranking de EY. Quanto menor, melhor (p. 51) |
| **Lote (tranche)** | Grupo de 5 a 7 ações compradas na mesma data (p. 103–104) |
| **Aniversário do lote** | Data em que o lote completa 1 ano e deve ser vendido e substituído (p. 104, Passo 6) |
| **Universo** | Conjunto de empresas elegíveis depois dos filtros (p. 51, p. 105, nota 48) |
| **COTAHIST** | Arquivo de série histórica de cotações da B3 |
| **DFP / ITR** | Demonstrações Financeiras Padronizadas (anuais) e Informações Trimestrais, entregues à CVM |
