# E3 — Ranking da Fórmula Mágica Specification

**Approved**: 2026-11-04 - user: "aprovado"

## Problem Statement

A E2 entrega o universo elegível com ROC e EY, mas o usuário ainda não vê a Fórmula Mágica: não há posição em cada indicador, pontuação combinada, posição final nem as 30 primeiras. Nada fica guardado, então não dá para auditar um cálculo passado nem comparar duas datas. A E3 é a primeira versão útil para o usuário: um ranking navegável, auditável e exportável.

## Goals

- [ ] O usuário importa os dados, abre "Ranking", vê as 30 primeiras com ROC e EY, abre a memória de cálculo de qualquer empresa e exporta o resultado (DoD da E3).
- [ ] Os dois casos de teste de 03 §3 passam, e recalcular com os mesmos dados gera um snapshot de mesmo hash (RNF-PRE-02).
- [ ] Com os dados reais em `data/app.db`, calcular universo, indicadores e ranking leva ≤ 5 s (RNF-DES-01).
- [ ] Cada snapshot guarda data-base, parâmetros, versão do algoritmo e linhas, e nunca é alterado depois de criado.

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Recomendação de compra, lotes e bloqueio efetivo de compra | E4 (RF-CAR-*). A E3 só marca `ebit_negativo` e mantém `resultado_recente` |
| Modo alternativo ROA + P/L e comparação entre métodos | E7 (RF-ALT-*) |
| Gráfico do histórico de posição | O usuário escolheu não instalar Recharts agora; o histórico é uma tabela |
| Apagar ou editar snapshots | Snapshots são imutáveis (RF-RNK-03); nada pede remoção |
| Snapshot automático ao abrir a tela ou após importação | O usuário escolheu o botão "Calcular ranking" |
| Exportar em PDF | RF-EXP-01 pede CSV e XLSX |
| Fechamento da E2 (C88: valor de mercado da B3 e documentos do ENET em `conferencia-10-empresas.md`) | Ação manual pendente do usuário, registrada no Handoff da E2; não bloqueia o código da E3 |
| Cadastro, FCA e setor point-in-time | AD-011; fica para a E6 |
| AD-004(a), aviso de buraco no COTAHIST diário | Pertence à prévia de upload do `market-data` |
| CI remota | AD-003 |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Quando criar snapshot | Botão "Calcular ranking" em `/ranking`. Se já existe snapshot com a mesma data-base e o mesmo hash de conteúdo, o sistema devolve esse | Pergunta "Quando um snapshot de ranking deve ser criado?" | y - user: "Botão + reuso (Recomendado)" |
| Top 30 e resultado recente | Top 30 = as 30 primeiras posições sem `ebit_negativo`. Quem tem `resultado_recente` conta e mantém o alerta | Pergunta "Uma empresa com resultado divulgado há poucos dias conta no Top 30?" | y - user: "Conta, com aviso (Recomendado)" |
| Escopo da comparação | Entrou e saiu = pertencer ao Top 30. Subiu e desceu = variação da posição final de toda empresa presente nos dois snapshots | Pergunta "Na comparação de dois snapshots, quem entrou e quem saiu se refere a quê?" | y - user: "Top 30 + variação (Recomendado)" |
| Dependências da web | Instala `@tanstack/react-table`. O histórico de posição é uma tabela; Recharts fica fora | Pergunta sobre dependências de runtime; ADR-0001 já prevê TanStack Table | y - user: "Só TanStack Table (Recomendado)" |
| Entrada do ranking | As elegíveis do universo da E2 para a mesma data-base e os parâmetros salvos no momento do cálculo | 03 §3: "as empresas do universo depois de U1–U10" | y - doc 03 |
| Ticker da linha | O ticker representativo que a E2 já devolve por empresa; é ele o desempate (c) | 03 §3 (c) fala em "ticker representativo" | y - código/doc 03 |
| Hash de conteúdo | SHA-256 da serialização canônica de data-base, parâmetros, versão do algoritmo e linhas (memória incluída), sem `id` nem `createdAt` | RNF-PRE-02 pede comparação por hash; `id` e `createdAt` mudam a cada execução | y - user: "aprovado" |
| Memória de cálculo | Guardada no snapshot, junto da linha, no momento do cálculo | Uma reimportação posterior não pode mudar a auditoria de um snapshot imutável | y - user: "aprovado" |
| Versão do algoritmo | `1.0.0` na E3, com histórico em nova seção "Versões do algoritmo" no fim do doc 03 | RNF-PRE-05 pede changelog; o doc 03 é a fonte das fórmulas. Não altera nenhuma fórmula | y - user: "aprovado" |
| Formato do CSV | UTF-8 com BOM, separador `;`, decimal com vírgula, datas `DD/MM/AAAA`, percentuais como número (`16,67`), aviso legal na primeira linha | Abre certo no Excel em pt-BR (RNF-USA-01) | y - user: "aprovado" |
| Formato do XLSX | Aba "Ranking" com o aviso legal na linha 1 e o cabeçalho na linha 3; aba "Parâmetros" com data-base, versão do algoritmo, parâmetros e o aviso. Valores numéricos como número, percentuais com formato `0,00%` | Números editáveis no Excel; o aviso aparece nas duas abas (RNF-LEG-01) | y - user: "aprovado" |
| Rotas | `/ranking`, `/ranking/comparacao` e `/ranking/:ticker`; o snapshot escolhido vai na query `?snapshot=<id>` | `/ranking` e `/ranking/:ticker` estão em `frontend-react.md`; `/ranking/comparacao` entra na lista | y - user: "aprovado" |
| Página da tabela | 50 linhas por página, ordem inicial pela posição final | O universo real tem ~110 elegíveis; 50 mantém o Top 30 numa página só | y - user: "aprovado" |
| Livro nos tooltips | ROC → p. 45–46 e p. 123; EY → p. 124; pontuação combinada e posição final → p. 51–52; Top 30 → p. 102; `ebit_negativo` → p. 51 | RF-EDU-01 e 03 §3 | y - user: "aprovado" |
| Largura mínima | 360 px sem rolagem horizontal da página; a tabela rola dentro do próprio contêiner | Mesmo critério da E2; RNF-USA-04 não lista o ranking, mas a E2 já adotou | y - user: "aprovado" |
| Branch | `feat/screening-ranking`, criada a partir de `feat/screening-universo` | A E2 ainda não está em `main` e o repositório não tem remote | y - user: "aprovado" |

**Open questions:** none - all resolved or logged above (required before the spec is confirmed).

---

## User Stories

### P1: Cálculo do ranking ⭐ MVP

**User Story**: Como investidor, quero as empresas ordenadas pela Fórmula Mágica para saber quais combinam melhor retorno sobre o capital e rendimento de resultado.

**Why P1**: É o coração do livro (RF-RNK-01, p. 51–52).

**Acceptance Criteria**:

1. RNK-01: The system SHALL atribuir `pos_ROC` ordenando ROC decrescente, com 1 para o maior ROC e empates na mesma posição pelo método "min" (1, 2, 2, 4).
2. RNK-02: The system SHALL atribuir `pos_EY` ordenando EY decrescente, com 1 para o maior EY e empates na mesma posição pelo método "min".
3. RNK-03: The system SHALL calcular `CombinedRank = pos_ROC + pos_EY`.
4. RNK-04: The system SHALL ordenar por `CombinedRank` crescente e desempatar, nessa ordem, por maior EY, maior ROC e ticker em ordem alfabética.
5. RNK-05: The system SHALL atribuir `finalPosition` de 1 a n, contígua e sem repetição, e `Decile = ceil(10 × finalPosition / n)`.
6. RNK-06: WHEN o ranking recebe as empresas A–E do Caso 1 de 03 §3 THEN o sistema SHALL produzir as posições finais A=2, B=1, C=3, D=5, E=4 e as pontuações A=5, B=4, C=6, D=8, E=7.
7. RNK-07: WHEN o ranking recebe X (ROC 20%, EY 10%) e Y (ROC 10%, EY 20%) THEN o sistema SHALL colocar Y em 1 e X em 2, ambas com pontuação 3.
8. RNK-08: IF `ebitTtm` ≤ 0 THEN o sistema SHALL manter a empresa no ranking, na posição que a fórmula der, com a marcação `ebit_negativo`.
9. RNK-09: The system SHALL compor o Top 30 com as 30 menores posições finais sem `ebit_negativo`; `resultado_recente` não tira a empresa do Top 30.
10. RNK-10: IF há menos de 30 empresas sem `ebit_negativo` THEN o sistema SHALL pôr todas elas no Top 30.
11. RNK-11: The system SHALL calcular o ranking com `Decimal`, sem converter ROC ou EY para `number`.
12. RNK-12: WHEN o ranking recebe as mesmas empresas em ordem de entrada diferente THEN o sistema SHALL produzir as mesmas linhas na mesma ordem.

**Independent Test**: O teste de domínio do ranker passa os Casos 1 e 2 de 03 §3 e um caso com EBIT negativo que cai para o fim, sem entrar no Top 30.

---

### P1: Snapshot imutável ⭐ MVP

**User Story**: Como investidor, quero que cada ranking calculado fique guardado como estava para auditar e comparar depois.

**Why P1**: RF-RNK-03, RNF-PRE-02 e RNF-PRE-05; a E4 recomenda a partir de um snapshot.

**Acceptance Criteria**:

1. SNP-01: WHEN o usuário pede o cálculo para uma data-base THEN o sistema SHALL calcular universo, indicadores e ranking e salvar um snapshot com data-base, parâmetros usados, versão do algoritmo, hash de conteúdo, data de criação e linhas.
2. SNP-02: The system SHALL guardar em cada linha: posição final, ticker, CNPJ, nome, setor, ROC, EY, `pos_ROC`, `pos_EY`, pontuação, decil, valor de mercado, liquidez, marcações, se está no Top 30 e a memória de cálculo.
3. SNP-03: The system SHALL guardar `algorithmVersion` em semver, `1.0.0` nesta etapa.
4. SNP-04: WHEN o cálculo é repetido com os mesmos dados, parâmetros e versão THEN o sistema SHALL produzir o mesmo hash de conteúdo.
5. SNP-05: IF já existe snapshot com a mesma data-base e o mesmo hash de conteúdo THEN o sistema SHALL devolver esse snapshot com HTTP 200, sem criar outro.
6. SNP-06: WHEN o cálculo gera um hash novo THEN o sistema SHALL criar o snapshot e responder HTTP 201.
7. SNP-07: The system SHALL não oferecer nenhuma operação que altere ou apague um snapshot ou suas linhas.
8. SNP-08: IF a data-base pedida é posterior a hoje THEN o sistema SHALL responder HTTP 422 com Problem Details em pt-BR e não criar snapshot.
9. SNP-09: IF não há cotação até a data-base THEN o sistema SHALL responder HTTP 422 com Problem Details em pt-BR e não criar snapshot.
10. SNP-10: WHEN a data-base é omitida THEN o sistema SHALL usar o último pregão importado.
11. SNP-11: IF o universo da data-base não tem nenhuma elegível THEN o sistema SHALL salvar o snapshot com zero linhas e tamanho de universo 0.
12. SNP-12: The system SHALL listar os snapshots do mais recente para o mais antigo por data de criação, com id, data-base, data de criação, versão do algoritmo e tamanho do universo.
13. SNP-13: IF o snapshot pedido não existe THEN o sistema SHALL responder HTTP 404 com Problem Details em pt-BR.
14. SNP-14: The system SHALL usar só dados com `receivedAt` ≤ data-base e cotações ≤ data-base no snapshot, herdando o point-in-time da E2.
15. SNP-15: WHEN um snapshot é criado THEN o sistema SHALL registrar no log `ranking.calculated` com data-base, id, tamanho do universo, tempo em ms e se foi reaproveitado.

**Independent Test**: Chamar o cálculo duas vezes seguidas devolve 201 e depois 200 com o mesmo id e o mesmo hash; mudar um parâmetro e recalcular cria um snapshot novo.

---

### P1: Tela de ranking ⭐ MVP

**User Story**: Como investidor, quero ver o ranking numa tabela com as 30 primeiras destacadas para escolher onde olhar primeiro.

**Why P1**: RF-RNK-02 e o DoD da E3.

**Acceptance Criteria**:

1. WEB-01: WHEN o usuário abre `/ranking` THEN o sistema SHALL mostrar o snapshot mais recente, ou o da query `?snapshot=<id>` quando informado.
2. WEB-02: The system SHALL mostrar na tabela as colunas posição final, ticker, nome, setor, ROC, EY, pos. ROC, pos. EY, pontuação, decil, valor de mercado, liquidez e marcações.
3. WEB-03: The system SHALL destacar as linhas do Top 30 com o selo "Top 30".
4. WEB-04: The system SHALL mostrar a marcação `ebit_negativo` com o selo "Não elegível para compra".
5. WEB-05: The system SHALL mostrar a marcação `resultado_recente` com o ícone de alerta da E2 e as demais marcações da E2 com os mesmos selos.
6. WEB-06: The system SHALL mostrar no cabeçalho a data-base, a versão do algoritmo, o tamanho do universo e os parâmetros usados no snapshot.
7. WEB-07: WHEN o usuário clica no cabeçalho de uma coluna THEN o sistema SHALL ordenar por ela, alternando crescente e decrescente, e marcar a coluna com `aria-sort`.
8. WEB-08: WHEN o usuário digita na busca THEN o sistema SHALL mostrar só as linhas cujo ticker ou nome contém o texto, sem diferenciar maiúsculas, minúsculas e acentos.
9. WEB-09: The system SHALL paginar a tabela em 50 linhas, com "Página X de Y" e botões anterior e próxima.
10. WEB-10: WHEN a busca ou a ordenação muda THEN o sistema SHALL voltar para a página 1.
11. WEB-11: WHEN o usuário escolhe outro snapshot no seletor THEN o sistema SHALL mostrar esse snapshot e pôr o id em `?snapshot=<id>`.
12. WEB-12: WHEN o usuário usa "Calcular ranking" com uma data-base THEN o sistema SHALL chamar o cálculo, desabilitar o botão com o texto "Calculando…" até a resposta e, ao fim, mostrar o snapshot devolvido.
13. WEB-13: WHEN o cálculo devolve um snapshot já existente THEN o sistema SHALL mostrar o toast "Os dados não mudaram: este é o mesmo ranking de DD/MM/AAAA" com a data de criação do snapshot.
14. WEB-14: IF o cálculo falha THEN o sistema SHALL mostrar um toast com o `detail` do Problem Details e manter o snapshot que estava na tela.
15. WEB-15: WHILE não existe nenhum snapshot the system SHALL mostrar "Nenhum ranking calculado ainda" e o botão "Calcular ranking".
16. WEB-16: WHILE o snapshot carrega the system SHALL mostrar skeletons no lugar do cabeçalho e da tabela.
17. WEB-17: IF a leitura do snapshot falha THEN o sistema SHALL mostrar a mensagem de erro com o botão "Tentar novamente".
18. WEB-18: WHEN o usuário clica no ticker de uma linha THEN o sistema SHALL abrir `/ranking/:ticker?snapshot=<id>`.
19. WEB-19: The system SHALL formatar números como `1.234,56`, percentuais como `16,67%`, datas como `DD/MM/AAAA` e dinheiro com `R$` (RNF-USA-01).
20. WEB-20: WHILE a janela tem 360 px de largura the system SHALL não rolar a página na horizontal; a tabela rola dentro do próprio contêiner.
21. WEB-21: The system SHALL mostrar o item "Ranking" na barra lateral, apontando para `/ranking`.
22. WEB-22: The system SHALL usar cabeçalhos de tabela com `<th scope="col">` e permitir ordenar, buscar, paginar e calcular só com o teclado (RNF-USA-03).

**Independent Test**: Com MSW servindo um snapshot de 40 linhas, a tela mostra 30 selos "Top 30", ordena por EY, busca "weg" e pagina.

---

### P1: Memória de cálculo ⭐ MVP

**User Story**: Como investidor, quero ver de onde veio cada número de uma empresa para confiar no ranking e conferir na CVM.

**Why P1**: RF-IND-05 e o DoD da E3.

**Acceptance Criteria**:

1. DET-01: The system SHALL guardar na memória de cada linha as contas CVM usadas, cada uma com código, descrição, valor, tipo de documento (ITR ou DFP), `referenceDate`, `version`, `receivedAt` e link do documento (`LINK_DOC`).
2. DET-02: The system SHALL guardar na memória, por ticker usado no valor de mercado, o preço, a data do pregão e a quantidade de ações em circulação.
3. DET-03: The system SHALL guardar na memória cada passo da fórmula com o valor obtido: EBIT LTM (com os termos do LTM quando vem de ITR), CGL, capital tangível, ROC, valor de mercado, dívida líquida, EV e EY.
4. DET-04: The system SHALL guardar na memória os valores de `pos_ROC`, `pos_EY`, pontuação, posição final e decil.
5. DET-05: WHEN o usuário abre `/ranking/:ticker?snapshot=<id>` THEN o sistema SHALL mostrar a memória de cálculo da empresa nesse snapshot.
6. DET-06: WHEN o usuário abre `/ranking/:ticker` sem snapshot THEN o sistema SHALL usar o snapshot mais recente.
7. DET-07: The system SHALL mostrar cada valor de conta com um link "Ver na CVM" para o `LINK_DOC`, aberto em nova aba.
8. DET-08: IF o ticker não está no snapshot THEN o sistema SHALL responder HTTP 404 e a tela SHALL mostrar "Empresa fora deste ranking" com o link de volta para `/ranking`.
9. DET-09: WHERE a empresa tem marcações the system SHALL mostrá-las no topo do detalhe com os mesmos selos da tabela.
10. DET-10: The system SHALL mostrar os valores da memória sem arredondar além da formatação: dinheiro com 2 casas e percentuais com 2 casas.

**Independent Test**: O detalhe da WEG mostra a conta 3.05 com o valor do ITR, a data de entrega, o link do documento e o EY igual ao da tabela.

---

### P1: Exportação ⭐ MVP

**User Story**: Como investidor, quero exportar o ranking para trabalhar com ele em planilha.

**Why P1**: RF-EXP-01 e o DoD da E3.

**Acceptance Criteria**:

1. EXP-01: WHEN o usuário usa "Exportar CSV" THEN o sistema SHALL baixar `ranking-AAAA-MM-DD.csv` do snapshot na tela.
2. EXP-02: WHEN o usuário usa "Exportar XLSX" THEN o sistema SHALL baixar `ranking-AAAA-MM-DD.xlsx` do snapshot na tela.
3. EXP-03: The system SHALL exportar todas as colunas da tabela, o selo Top 30 e a memória resumida: EBIT LTM, CGL, imobilizado, capital tangível, valor de mercado, dívida líquida, EV, data de referência, versão e data de entrega da demonstração.
4. EXP-04: The system SHALL escrever o CSV em UTF-8 com BOM, separador `;`, decimal com vírgula e datas `DD/MM/AAAA`.
5. EXP-05: The system SHALL escrever o XLSX com a aba "Ranking" e a aba "Parâmetros", esta com data-base, versão do algoritmo e parâmetros do snapshot.
6. EXP-06: The system SHALL incluir o aviso legal de RNF-LEG-01, palavra por palavra, na primeira linha do CSV e nas duas abas do XLSX.
7. EXP-07: The system SHALL exportar as linhas na ordem da posição final.
8. EXP-08: IF o formato pedido não é `csv` nem `xlsx` THEN o sistema SHALL responder HTTP 400 com Problem Details.

**Independent Test**: Exportar um snapshot de 3 linhas em CSV produz o aviso, o cabeçalho e 3 linhas com vírgula decimal; o XLSX abre com as duas abas.

---

### P2: Comparação entre snapshots

**User Story**: Como investidor, quero comparar dois rankings para ver o que mudou entre duas datas.

**Why P2**: RF-RNK-03 CA2; útil, mas o ranking funciona sem ela.

**Acceptance Criteria**:

1. CMP-01: WHEN o usuário escolhe um snapshot "de" e um "para" em `/ranking/comparacao` THEN o sistema SHALL mostrar quem entrou no Top 30, quem saiu do Top 30 e a variação da posição final de toda empresa presente nos dois.
2. CMP-02: The system SHALL calcular a variação como `posição em "de" − posição em "para"`, positiva quando a empresa subiu.
3. CMP-03: The system SHALL listar quem subiu e quem desceu ordenado pela variação absoluta decrescente, com desempate por ticker.
4. CMP-04: The system SHALL listar à parte as empresas que estão em só um dos dois snapshots, como "Só em DD/MM/AAAA".
5. CMP-05: IF os dois snapshots escolhidos são o mesmo THEN o sistema SHALL mostrar "Escolha dois rankings diferentes" sem chamar a API.
6. CMP-06: IF um dos snapshots não existe THEN o sistema SHALL responder HTTP 404 com Problem Details.
7. CMP-07: The system SHALL calcular a comparação na API, não na tela.
8. CMP-08: The system SHALL pôr os ids escolhidos em `?de=<id>&para=<id>` e abrir a comparação a partir desses parâmetros.
9. CMP-09: WHILE há menos de dois snapshots the system SHALL mostrar "É preciso ter dois rankings calculados para comparar".

**Independent Test**: Dois snapshots com Top 30 diferentes em duas empresas mostram as duas entradas, as duas saídas e as variações.

---

### P2: Histórico de posição

**User Story**: Como investidor, quero ver como a posição de uma empresa evoluiu nos rankings guardados.

**Why P2**: RF-RNK-04 é S (deveria).

**Acceptance Criteria**:

1. HIS-01: WHEN o usuário abre o detalhe de uma empresa THEN o sistema SHALL mostrar uma tabela com data-base, data de criação, posição final, decil e se estava no Top 30, para cada snapshot.
2. HIS-02: IF a empresa não está num snapshot THEN o sistema SHALL mostrar "Fora do ranking" na linha desse snapshot.
3. HIS-03: The system SHALL ordenar o histórico por data-base decrescente e, na mesma data-base, por data de criação decrescente.

**Independent Test**: Uma empresa presente em 2 de 3 snapshots mostra 3 linhas, uma delas "Fora do ranking".

---

### P2: Explicações e aviso legal

**User Story**: Como investidor iniciante, quero entender cada indicador sem sair da tela e saber que não é recomendação.

**Why P2**: RF-EDU-01 é S; RF-EDU-04 e RNF-LEG-01 são M e já estão no layout.

**Acceptance Criteria**:

1. EDU-01: The system SHALL ter um botão "Por quê?" junto de ROC, EY, pontuação, posição final, Top 30 e "Não elegível para compra", que abre uma explicação curta com a referência ao livro.
2. EDU-02: The system SHALL mostrar a referência como "Livro, p. N" pelo componente `BookReference`, com as páginas da tabela de assumptions.
3. EDU-03: The system SHALL abrir e fechar a explicação pelo teclado, com `aria-label` no botão.
4. LEG-01: The system SHALL mostrar o aviso legal de RNF-LEG-01 em `/ranking`, `/ranking/comparacao` e `/ranking/:ticker`.

**Independent Test**: Na tela de ranking, o botão "Por quê?" de ROC mostra "Livro, p. 45–46 e p. 123"; o aviso legal está nas três rotas.

---

### P1: Desempenho e documentação ⭐ MVP

**User Story**: Como investidor, quero o ranking em poucos segundos e as regras documentadas para usar no dia a dia.

**Why P1**: RNF-DES-01 e RNF-PRE-05 são M.

**Acceptance Criteria**:

1. PER-01: WHEN o cálculo roda sobre a base real em `data/app.db` THEN o sistema SHALL criar o snapshot em ≤ 5 s, medido do pedido à resposta.
2. DOC-01: The system SHALL ter, no fim do doc 03, a seção "Versões do algoritmo" com a entrada `1.0.0`.
3. DOC-02: The system SHALL marcar RF-RNK-01 a 04, RF-IND-05, RF-EXP-01, RF-EDU-01 e RF-EDU-04 como implementados em `07-rastreabilidade.md`.
4. DOC-03: The system SHALL acrescentar `/ranking/comparacao` à lista de rotas de `frontend-react.md`.

**Independent Test**: O script de prova real calcula o ranking sobre `data/app.db` e imprime o tempo e as 30 primeiras.

---

## Edge Cases

- IF duas empresas têm a mesma pontuação, o mesmo EY e o mesmo ROC THEN o sistema SHALL desempatar pelo ticker em ordem alfabética (RNK-04).
- IF todas as empresas têm o mesmo ROC THEN o sistema SHALL dar `pos_ROC` = 1 a todas (RNK-01).
- WHEN n = 1 THEN o sistema SHALL dar posição final 1 e decil 10 (RNK-05).
- IF há menos de 30 empresas sem `ebit_negativo` THEN o Top 30 SHALL ter todas elas (RNK-10).
- IF o universo é vazio THEN o snapshot SHALL ter zero linhas (SNP-11) e a tela SHALL mostrar a tabela vazia com "Nenhuma empresa elegível nesta data-base".
- IF o usuário clica duas vezes em "Calcular ranking" THEN o botão SHALL estar desabilitado no segundo clique (WEB-12) e o servidor SHALL reaproveitar o snapshot de mesmo hash (SNP-05).
- IF a busca não encontra nada THEN a tabela SHALL mostrar "Nenhuma empresa encontrada para \"<texto>\"".

## Implicit-requirement sweep

| Dimension | Resolution |
| --------- | ---------- |
| Input validation & bounds | SNP-08, SNP-10, EXP-08, CMP-05; `asOf` validado pelo contrato `local-date-string` |
| Failure / partial-failure states | SNP-08, SNP-09, WEB-14, WEB-17; o snapshot e as linhas são gravados numa transação só |
| Idempotency / retry / duplicate handling | SNP-04, SNP-05 |
| Auth boundaries & rate limits | N/A because o sistema é pessoal e a autenticação é E5 (RNF-SEG-02) |
| Concurrency / ordering | SNP-05 com índice único (data-base, hash); WEB-12 desabilita o botão; RNK-12 |
| Data lifecycle / expiry | SNP-07: snapshots ficam para sempre, sem edição nem remoção |
| Observability | SNP-15 |
| External-dependency failure | N/A because o cálculo só lê a base local |
| State-transition integrity | SNP-07: o snapshot só tem o estado "criado" |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| RNK-01 | P1: Cálculo do ranking | Design | Pending |
| RNK-02 | P1: Cálculo do ranking | Design | Pending |
| RNK-03 | P1: Cálculo do ranking | Design | Pending |
| RNK-04 | P1: Cálculo do ranking | Design | Pending |
| RNK-05 | P1: Cálculo do ranking | Design | Pending |
| RNK-06 | P1: Cálculo do ranking | Design | Pending |
| RNK-07 | P1: Cálculo do ranking | Design | Pending |
| RNK-08 | P1: Cálculo do ranking | Design | Pending |
| RNK-09 | P1: Cálculo do ranking | Design | Pending |
| RNK-10 | P1: Cálculo do ranking | Design | Pending |
| RNK-11 | P1: Cálculo do ranking | Design | Pending |
| RNK-12 | P1: Cálculo do ranking | Design | Pending |
| SNP-01 | P1: Snapshot imutável | Design | Pending |
| SNP-02 | P1: Snapshot imutável | Design | Pending |
| SNP-03 | P1: Snapshot imutável | Design | Pending |
| SNP-04 | P1: Snapshot imutável | Design | Pending |
| SNP-05 | P1: Snapshot imutável | Design | Pending |
| SNP-06 | P1: Snapshot imutável | Design | Pending |
| SNP-07 | P1: Snapshot imutável | Design | Pending |
| SNP-08 | P1: Snapshot imutável | Design | Pending |
| SNP-09 | P1: Snapshot imutável | Design | Pending |
| SNP-10 | P1: Snapshot imutável | Design | Pending |
| SNP-11 | P1: Snapshot imutável | Design | Pending |
| SNP-12 | P1: Snapshot imutável | Design | Pending |
| SNP-13 | P1: Snapshot imutável | Design | Pending |
| SNP-14 | P1: Snapshot imutável | Design | Pending |
| SNP-15 | P1: Snapshot imutável | Design | Pending |
| WEB-01 | P1: Tela de ranking | Design | Pending |
| WEB-02 | P1: Tela de ranking | Design | Pending |
| WEB-03 | P1: Tela de ranking | Design | Pending |
| WEB-04 | P1: Tela de ranking | Design | Pending |
| WEB-05 | P1: Tela de ranking | Design | Pending |
| WEB-06 | P1: Tela de ranking | Design | Pending |
| WEB-07 | P1: Tela de ranking | Design | Pending |
| WEB-08 | P1: Tela de ranking | Design | Pending |
| WEB-09 | P1: Tela de ranking | Design | Pending |
| WEB-10 | P1: Tela de ranking | Design | Pending |
| WEB-11 | P1: Tela de ranking | Design | Pending |
| WEB-12 | P1: Tela de ranking | Design | Pending |
| WEB-13 | P1: Tela de ranking | Design | Pending |
| WEB-14 | P1: Tela de ranking | Design | Pending |
| WEB-15 | P1: Tela de ranking | Design | Pending |
| WEB-16 | P1: Tela de ranking | Design | Pending |
| WEB-17 | P1: Tela de ranking | Design | Pending |
| WEB-18 | P1: Tela de ranking | Design | Pending |
| WEB-19 | P1: Tela de ranking | Design | Pending |
| WEB-20 | P1: Tela de ranking | Design | Pending |
| WEB-21 | P1: Tela de ranking | Design | Pending |
| WEB-22 | P1: Tela de ranking | Design | Pending |
| DET-01 | P1: Memória de cálculo | Design | Pending |
| DET-02 | P1: Memória de cálculo | Design | Pending |
| DET-03 | P1: Memória de cálculo | Design | Pending |
| DET-04 | P1: Memória de cálculo | Design | Pending |
| DET-05 | P1: Memória de cálculo | Design | Pending |
| DET-06 | P1: Memória de cálculo | Design | Pending |
| DET-07 | P1: Memória de cálculo | Design | Pending |
| DET-08 | P1: Memória de cálculo | Design | Pending |
| DET-09 | P1: Memória de cálculo | Design | Pending |
| DET-10 | P1: Memória de cálculo | Design | Pending |
| EXP-01 | P1: Exportação | Design | Pending |
| EXP-02 | P1: Exportação | Design | Pending |
| EXP-03 | P1: Exportação | Design | Pending |
| EXP-04 | P1: Exportação | Design | Pending |
| EXP-05 | P1: Exportação | Design | Pending |
| EXP-06 | P1: Exportação | Design | Pending |
| EXP-07 | P1: Exportação | Design | Pending |
| EXP-08 | P1: Exportação | Design | Pending |
| CMP-01 | P2: Comparação entre snapshots | Design | Pending |
| CMP-02 | P2: Comparação entre snapshots | Design | Pending |
| CMP-03 | P2: Comparação entre snapshots | Design | Pending |
| CMP-04 | P2: Comparação entre snapshots | Design | Pending |
| CMP-05 | P2: Comparação entre snapshots | Design | Pending |
| CMP-06 | P2: Comparação entre snapshots | Design | Pending |
| CMP-07 | P2: Comparação entre snapshots | Design | Pending |
| CMP-08 | P2: Comparação entre snapshots | Design | Pending |
| CMP-09 | P2: Comparação entre snapshots | Design | Pending |
| HIS-01 | P2: Histórico de posição | Design | Pending |
| HIS-02 | P2: Histórico de posição | Design | Pending |
| HIS-03 | P2: Histórico de posição | Design | Pending |
| EDU-01 | P2: Explicações e aviso legal | Design | Pending |
| EDU-02 | P2: Explicações e aviso legal | Design | Pending |
| EDU-03 | P2: Explicações e aviso legal | Design | Pending |
| LEG-01 | P2: Explicações e aviso legal | Design | Pending |
| PER-01 | P1: Desempenho e documentação | Design | Pending |
| DOC-01 | P1: Desempenho e documentação | Design | Pending |
| DOC-02 | P1: Desempenho e documentação | Design | Pending |
| DOC-03 | P1: Desempenho e documentação | Design | Pending |

**Coverage:** 87 total, 87 mapped to tasks (tasks.md), 0 unmapped

Origem: RF-RNK-01 → RNK-*; RF-RNK-02 → WEB-*; RF-RNK-03 → SNP-*, CMP-*; RF-RNK-04 → HIS-*; RF-IND-05 → DET-*; RF-EXP-01 → EXP-*; RF-EDU-01 → EDU-*; RF-EDU-04 e RNF-LEG-01 → LEG-01, EXP-06; RNF-PRE-02 → SNP-04, RNK-12; RNF-PRE-05 → SNP-03, DOC-01; RNF-USA-01..04 → WEB-19, WEB-20, WEB-22; RNF-DES-01 → PER-01.

## Sources

- `docs/requisitos/04-requisitos-funcionais.md` - RF-RNK-01..04, RF-IND-05, RF-EXP-01, RF-EDU-01, RF-EDU-04
- `docs/requisitos/05-requisitos-nao-funcionais.md` - RNF-LEG-01, RNF-PRE-02, RNF-PRE-05, RNF-USA-01..04, RNF-DES-01
- `docs/requisitos/03-especificacao-dos-calculos.md` §3 - algoritmo, desempates e casos de teste
- `docs/requisitos/06-etapas-de-implementacao.md` E3 - entregáveis e DoD
- `.specs/features/e2-universo-indicadores/spec.md` - universo e indicadores que o ranking consome
- `docs/adr/0001-stack-tecnologica.md` - TanStack Table

---

## Success Criteria

- [ ] O percurso do DoD (importar → Ranking → Top 30 → memória → exportar) funciona na base real.
- [ ] O cálculo sobre a base real leva ≤ 5 s.
- [ ] Dois cálculos seguidos com os mesmos dados dão o mesmo hash.
