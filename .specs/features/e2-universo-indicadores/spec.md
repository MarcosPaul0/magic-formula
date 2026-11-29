# E2 — Universo e indicadores Specification

**Approved**: 2026-10-31 - user: "aprovado"

## Problem Statement

A base local já tem demonstrações, cotações e cadastro, mas o sistema ainda não calcula nada com eles. A E2 calcula ROC e EY e aplica os filtros U1–U10 para qualquer data-base, usando só dados já públicos naquela data. O resultado é a lista de empresas elegíveis e excluídas, com o motivo de cada exclusão, que o ranking da E3 vai consumir.

Os dados reais de 2026-10-30 mostraram que aplicar o doc 03 ao pé da letra gera um universo errado: cerca de 74 de 250 empresas informam ações em milhares, e o FCA traz tickers inválidos para CSN, BTG e Marfrig. As correções estão em AD-005, AD-006 e AD-007.

## Goals

- [ ] Para a data-base atual, o sistema produz a lista de elegíveis e excluídas com motivo e valores.
- [ ] Os testes de referência e de point-in-time passam, e a cobertura do domínio é ≥ 90%.
- [ ] O usuário edita os parâmetros de triagem, vê as divergências do livro e restaura os padrões.
- [ ] O relatório de conferência das 10 empresas fica anexado, com os valores da B3 preenchidos pelo usuário (AD-008).

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Ranking, pontuação, posição final e decil (RF-RNK-*) | E3 |
| Snapshots e guarda dos valores intermediários em tabela (parte "guardados" de RF-IND-02 CA1) | E3 (RF-RNK-03). Na E2 os valores são calculados a cada leitura e devolvidos pela API |
| Tela de detalhe com memória de cálculo (RF-IND-05) | E3 |
| Marcação `ebit_negativo` (RF-RNK-01 CA2) | E3. O EBIT negativo já aparece nos valores da linha |
| Impedir a compra de quem tem resultado recente (RF-UNI-05) | E4 é quem compra. A E2 só marca e expõe `isPurchaseBlocked` |
| Facade pública de `screening` | Só tem consumidor na E3 |
| Modo alternativo ROA + P/L (03 §2.5) | E7 |
| Parâmetros de carteira (03 §4), fiscais e de backtest (03 §6) na tela de configuração | E4 e E6, junto de quem os consome |
| Aviso de buraco no COTAHIST diário, AD-004(a) | Pertence à prévia de upload do `market-data`; segue pendente em AD-004 |
| Ajuste de quantidade de ações por desdobramento entre o balanço e a data-base | E6 (03 §6). A diferença aparece na conferência da RNF-PRE-04 |
| CI remota | AD-003 |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Escala das ações | Inferida por VM/PL < 0,03; com PL ≤ 0, por quantidade média negociada > total de ações | Dado real (AD-005) | y - AD-005, user: "Inferir por P/VP (Recomendado)" |
| Tickers errados no FCA | Tabela de correções + complemento por prefixo no COTAHIST | Dado real (AD-007) | y - AD-007, user: "Correções + prefixo (Recomendado)" |
| Versão vigente sem linhas | Usa a demonstração anterior com linhas | AD-006 | y - AD-006, user: "Usar balanço anterior (Recomendado)" |
| Conferência das 10 empresas | Script independente + usuário preenche a B3 e confere 2 ou 3 documentos no ENET | AD-008 | y - AD-008, user: "Script + você na B3 (Recomendado)" |
| Cálculo sob demanda | Cada leitura recalcula; nada é guardado até os snapshots da E3 | YAGNI; RF-RNK-03 é E3 | y - user: "aprovado" |
| Tela do universo | Rota `/universo`, dentro de `features/ranking`, com elegíveis e excluídas | `folder-structure.md` não prevê feature de universo, e a E3 evolui essa feature. A rota não está na lista de `frontend-react.md` e entra nela | y - user: "aprovado" |
| Ordem da lista de elegíveis | Alfabética por ticker | Sem ranking na E2, qualquer outra ordem sugeriria recomendação | y - user: "aprovado" |
| BDR puro | Sai em U2 (`sem_ticker_acao`), porque U2 vem antes de U3 no doc 03. U3 pega quem tem ação e também BDR ou `ESPECI` iniciando com `DR` | A ordem U1→U10 é normativa, e o resultado fica fora do universo do mesmo jeito | y - user: "aprovado" |
| U9 | Exclui `SIT_EMISSOR` contendo `RECUPERAÇÃO`, `FALIDA`, `FALÊNCIA` ou `LIQUIDAÇÃO`. `PARALISADA` e `FASE PRÉ-OPERACIONAL` ficam | Valores reais do cadastro. Liquidação equivale a falência; paralisada não está no doc 03 | y - user: "aprovado" |
| Reinclusão de setores | Dois controles, "Financeiro" e "Utilidade Pública", que valem para as duas fontes (B3 e CVM) | RF-UNI-02 CA1 fala em setor, e a lista do doc 03 tem esses dois grupos | y - user: "aprovado" |
| Fonte setorial | Decidida por empresa: B3 se o prefixo do ticker estiver na classificação; senão, `SETOR_ATIV` | RF-UNI-02. Hoje 281 empresas têm B3 e 11 caem na CVM | y - código/dado |
| Consolidado × individual | Consolidado se a demonstração tiver a conta `1.01` consolidada; senão, individual. O escopo vale para todos os termos do cálculo | 02 §1 | y - doc 02 |
| Classe do ticker | Vem do FCA, não do dígito final | Dado real: há PN com final 3 | y - dado |
| Janela de liquidez curta | Com menos pregões que a janela, divide pelo número de pregões disponíveis | Primeira carga em janeiro (E1). Pregão é uma data com alguma cotação importada | y - user: "aprovado" |
| Faixas dos parâmetros | `minDailyLiquidity` ≥ 0; `liquidityWindowSessions` 1–252; `minMarketCap` ≥ 0; `maxStatementAgeDays` 1–730; `recentResultsDays` 0–60; `maxSessionsWithoutTrade` 0–42 | O doc 03 não define; as faixas evitam valores sem sentido | y - user: "aprovado" |
| `asOf` omitido | Último pregão importado | 03 §0 | y - doc 03 |
| Branch da E2 | Branch `feat/screening-universo` criada a partir de `feat/market-data-ingestao` | A E1 ainda não está em `main`, e o repositório não tem remote | y - user: "aprovado" |

**Decisões durante a execução (2026-10-31):** a prova real levou a AD-009 e AD-010, que acrescentam UNI-22 a UNI-25, IND-18, WEB-14 e TKR-06. UNI-03 passa a valer com a regra de UNI-23, e UNI-02 com a de UNI-24. Cada escolha está registrada com as palavras do usuário no `.specs/STATE.md`.

**Open questions:** none - all resolved or logged above (required before the spec is confirmed).

---

## User Stories

### P1: Fundamentos point-in-time ⭐ MVP

**User Story**: Como investidor, quero que cada cálculo use só o que já era público na data-base para que o resultado não dependa de informação futura.

**Why P1**: É invariante do negócio (RNF-PRE-03), e todos os indicadores dependem disso.

**Acceptance Criteria**:

1. PIT-01: WHEN há várias demonstrações entregues até `asOf` THEN o sistema SHALL escolher a de maior `referenceDate` e, nela, a maior `version` com `receivedAt ≤ asOf`.
2. PIT-02: IF uma demonstração tem `receivedAt` > `asOf` THEN o sistema SHALL ignorá-la em todos os termos do cálculo.
3. PIT-03: IF a versão vigente não tem linhas THEN o sistema SHALL usar a demonstração anterior com linhas e `receivedAt ≤ asOf` e marcar `versao_vigente_sem_linhas` (AD-006).
4. PIT-04: The system SHALL usar só cotações com data ≤ `asOf`.
5. PIT-05: IF o último negócio de um ticker tem mais de `maxSessionsWithoutTrade` pregões de atraso THEN o sistema SHALL tratar o ticker como sem preço.
6. PIT-06: WHEN a demonstração tem a conta `1.01` consolidada THEN o sistema SHALL usar o escopo consolidado em todos os termos; senão, SHALL usar o individual.
7. PIT-07: WHEN os mesmos dados e parâmetros são lidos duas vezes THEN o sistema SHALL devolver o mesmo resultado, com a mesma ordem.

**Independent Test**: Um documento entregue um dia depois da data-base não altera o resultado, e passa a alterar com a data-base seguinte.

---

### P1: Correção de tickers ⭐ MVP

**User Story**: Como investidor, quero que empresas líquidas com cadastro errado no FCA continuem no universo para que CSN e Klabin não sumam por erro da fonte.

**Why P1**: Sem isso, empresas relevantes saem por um defeito do dado (AD-007).

**Acceptance Criteria**:

1. TKR-01: WHEN o CNPJ está na tabela de correções THEN o sistema SHALL considerar os tickers cotados do código de emissor indicado. A tabela cobre CSN (`CSNA`), CSN Mineração (`CMIN`), BTG (`BPAC`), Marfrig (`MBRF`), C&A (`CEAB`) e Brisanet (`BRST`).
2. TKR-02: WHEN uma empresa tem ticker ativo no FCA THEN o sistema SHALL acrescentar os tickers cotados com o mesmo prefixo de 4 letras, final `3`, `4`, `5`, `6`, `7`, `8` ou `11` e `ESPECI` iniciando com `ON`, `PN` ou `UNT`.
3. TKR-03: The system SHALL derivar a classe do ticker acrescentado pelo `ESPECI`: `ON`→ON, `PN`→PN, `UNT`→UNIT.
4. TKR-04: IF um ticker com o prefixo tem final fora da lista de TKR-02 (por exemplo `AZUL53`) THEN o sistema SHALL ignorá-lo.
5. TKR-05: The system SHALL aplicar as correções na leitura, sem alterar as tabelas do `market-data`.
6. TKR-06: WHERE o FCA de uma empresa tem código `OBTC` ou mercado vazio em ticker líquido the system SHALL tratá-la pela tabela de correções, com os emissores `OBTC` e `MLAS`, se o CNPJ for inequívoco no FCA.

**Independent Test**: Com fixtures do FCA de Klabin só com `KLBN11` e cotações de `KLBN3` e `KLBN4`, o valor de mercado usa os dois preços.

---

### P1: Indicadores ⭐ MVP

**User Story**: Como investidor, quero ROC e EY calculados como no livro para confiar nos números da triagem.

**Why P1**: É o centro da Fórmula Mágica (RF-IND-01 a 04).

**Acceptance Criteria**:

1. IND-01: WHEN a demonstração vigente é uma DFP THEN o sistema SHALL usar como `ebitTtm` a conta `3.05` do exercício.
2. IND-02: WHEN a demonstração vigente é um ITR do 1º, 2º ou 3º trimestre THEN o sistema SHALL calcular `ebitTtm = YTD(Y,q) + Anual(Y−1) − YTD(Y−1,q)`, com testes de valores fixos de empresas reais para os 4 casos.
3. IND-03: WHEN o ITR tem exercício fora de dezembro THEN o sistema SHALL achar a DFP cuja `referenceDate` é o dia anterior ao início do exercício do ITR.
4. IND-04: IF o ITR não traz o comparativo `PREVIOUS` THEN o sistema SHALL usar o acumulado do ITR do mesmo trimestre do ano anterior, entregue até `asOf`.
5. IND-05: The system SHALL calcular o valor de `YTD(2026,2)` da WEG a partir da conta 3.05 acumulada = R$ 3.805.395 mil.
6. IND-06: The system SHALL calcular `NetWorkingCapital = (AC − CX − AF) − (PC − EF_CP)` e `TangibleCapital = max(CGL, 0) + IMOB` quando `floorNegativeWorkingCapital` é verdadeiro, sem usar o intangível.
7. IND-07: WHERE `floorNegativeWorkingCapital` é falso the system SHALL usar o CGL sem piso no capital tangível.
8. IND-08: The system SHALL calcular `ReturnOnCapital = ebitTtm / TangibleCapital` e `EarningsYield = ebitTtm / EnterpriseValue` com `Decimal`, sem arredondar no domínio.
9. IND-09: The system SHALL calcular `MarketCap = ações ON × preço ON + ações PN × preço PN`, sem ações em tesouraria, com o preço do PN mais líquido, e sem somar units.
10. IND-10: IF uma classe com ações em circulação não tem preço THEN o sistema SHALL usar o preço da outra classe e marcar `preco_estimado`.
11. IND-11: IF VM/PL < 0,03 com PL > 0 THEN o sistema SHALL multiplicar as quantidades por 1.000 e marcar `quantidade_acoes_inferida` (AD-005).
12. IND-12: IF PL ≤ 0 e a quantidade média diária negociada na janela de liquidez é maior que o total de ações THEN o sistema SHALL multiplicar as quantidades por 1.000 e marcar `quantidade_acoes_inferida` (AD-005).
13. IND-13: The system SHALL calcular `NetDebt = EF_CP + EF_LP − CX − AF` e aceitar valor negativo.
14. IND-14: WHERE `includeLeasesInDebt` está ligado the system SHALL somar à dívida as contas de arrendamento de `2.01.05` e `2.02.02`, sem somar uma conta e sua subconta.
15. IND-15: WHERE `includeMinorityInterestInEv` está ligado the system SHALL somar a conta `2.03.09` à dívida líquida.
16. IND-16: WHEN EV = 60 e EBIT = 10 (Companhias A e B, livro p. 126) THEN o sistema SHALL calcular EY de 16,67%, nas duas.
17. IND-17: WHEN uma empresa tem ON e PN (PETR3/PETR4) THEN o sistema SHALL usar o preço de cada classe no valor de mercado.
18. IND-18: WHEN o total de ações informado é ≥ 3 vezes ou ≤ 1/3 do total da demonstração anterior entregue até `asOf` THEN o sistema SHALL marcar `quantidade_acoes_suspeita` e manter o cálculo com o valor informado (AD-010).

**Independent Test**: Fixtures reduzidas de WEG e Petrobras geram os valores fixos calculados à mão.

---

### P1: Filtros do universo ⭐ MVP

**User Story**: Como investidor, quero que só as empresas que o livro aceita fiquem elegíveis, sabendo por que as outras saíram.

**Why P1**: É o entregável da etapa (RF-UNI-01).

**Acceptance Criteria**:

1. UNI-01: The system SHALL avaliar os filtros na ordem U1→U10 e registrar só o primeiro motivo que excluiu a empresa.
2. UNI-02: The system SHALL listar cada empresa uma única vez, por CNPJ, como elegível ou excluída.
3. UNI-03: IF `status` não é `ATIVO` THEN o sistema SHALL excluir com `nao_listada`.
4. UNI-04: IF não há ticker ativo ON, PN ou UNIT com mercado `Bolsa`, depois das correções THEN o sistema SHALL excluir com `sem_ticker_acao`.
5. UNI-05: IF a empresa tem ticker BDR ativo ou cotação com `ESPECI` iniciando com `DR` THEN o sistema SHALL excluir com `estrangeira_bdr`.
6. UNI-06: IF o setor econômico B3 da empresa é `Financeiro` THEN o sistema SHALL excluir com `setor_financeiro`.
7. UNI-07: IF o setor econômico B3 da empresa é `Utilidade Pública` THEN o sistema SHALL excluir com `setor_utilidade_publica`.
8. UNI-08: IF a empresa não tem classificação B3 e seu `SETOR_ATIV`, inclusive a variante `Emp. Adm. Part. - <setor>`, está na lista de 03 §1.2 THEN o sistema SHALL excluir com o motivo do grupo.
9. UNI-09: IF a demonstração vigente não existe ou tem `referenceDate` anterior a `asOf − maxStatementAgeDays` THEN o sistema SHALL excluir com `dados_desatualizados`.
10. UNI-10: IF falta um termo do EBIT, uma conta de 03 §2.2 ou §2.4, a composição de capital, ou o preço de todas as classes THEN o sistema SHALL excluir com `dados_incompletos`.
11. UNI-11: The system SHALL calcular a liquidez como a média de `volume` nos últimos `liquidityWindowSessions` pregões, contando zero nos pregões sem negócio, e usar o maior valor entre os tickers.
12. UNI-12: IF a liquidez é menor que `minDailyLiquidity` THEN o sistema SHALL excluir com `baixa_liquidez`.
13. UNI-13: IF o valor de mercado é menor que `minMarketCap` THEN o sistema SHALL excluir com `valor_mercado_abaixo_minimo`.
14. UNI-14: WHERE `excludeJudicialRecovery` está ligado, IF `issuerStatus` contém `RECUPERAÇÃO`, `FALIDA`, `FALÊNCIA` ou `LIQUIDAÇÃO` THEN o sistema SHALL excluir com `recuperacao_judicial`.
15. UNI-15: IF o capital tangível é ≤ 0 THEN o sistema SHALL excluir com `capital_tangivel_nao_positivo`.
16. UNI-16: IF o EV é ≤ 0 THEN o sistema SHALL excluir com `ev_nao_positivo`.
17. UNI-17: The system SHALL mostrar como ticker representativo o de maior volume médio, desempatando pela ordem alfabética.
18. UNI-18: WHEN `asOf − receivedAt` da demonstração vigente é ≤ `recentResultsDays` THEN o sistema SHALL marcar `resultado_recente` e manter a empresa elegível.
19. UNI-19: WHILE `blockRecentResults` está ligado the system SHALL devolver `isPurchaseBlocked` verdadeiro para a empresa com `resultado_recente`.
20. UNI-20: WHEN `SETOR_ATIV` é `Emp. Adm. Part. - Sem Setor Principal` e não há classificação B3 THEN o sistema SHALL manter a empresa no universo com a marcação `setor_indefinido`.
21. UNI-21: The system SHALL devolver, em cada excluída, o código do motivo, o texto em pt-BR e os valores que causaram a exclusão.
22. UNI-22: WHEN o cadastro da CVM é importado THEN o sistema SHALL guardar as linhas `TP_MERC = BOLSA`, de qualquer situação, e as linhas `SIT = ATIVO` de outros mercados, uma por CNPJ e com a linha `BOLSA` preferida, guardando o mercado.
23. UNI-23: IF a empresa `ATIVO` não tem `TP_MERC = BOLSA` mas tem ticker ativo com mercado `Bolsa` THEN o sistema SHALL considerá-la listada em U1 (AD-009).
24. UNI-24: IF a empresa não tem `TP_MERC = BOLSA` nem ticker ativo com mercado `Bolsa` THEN o sistema SHALL deixá-la fora das duas listas (AD-009).
25. UNI-25: WHEN um arquivo com o mesmo hash é reenviado depois de mudar a versão do parser THEN o sistema SHALL importá-lo de novo em vez de ignorá-lo.
26. UNI-26: WHEN a versão vigente está sem linhas THEN `resultado_recente` e `isPurchaseBlocked` SHALL usar o `receivedAt` dela.

**Independent Test**: Uma fixture com uma empresa para cada motivo gera exatamente os 12 motivos, cada um uma vez.

---

### P1: Parâmetros de triagem ⭐ MVP

**User Story**: Como investidor, quero ajustar os parâmetros e saber quando me afasto do livro para testar variações sem reimportar dados.

**Why P1**: RF-CFG-01, RF-UNI-02 e RF-UNI-03 são obrigatórios na etapa.

**Acceptance Criteria**:

1. CFG-01: The system SHALL guardar os parâmetros `minDailyLiquidity`, `liquidityWindowSessions`, `minMarketCap`, `maxStatementAgeDays`, `recentResultsDays`, `blockRecentResults`, `floorNegativeWorkingCapital`, `includeLeasesInDebt`, `includeMinorityInterestInEv`, `maxSessionsWithoutTrade`, `excludeJudicialRecovery` e `excludedSectors`.
2. CFG-02: WHEN nenhum parâmetro foi salvo THEN o sistema SHALL usar R$ 1.000.000/dia, 42 pregões, R$ 1 bilhão, 200 dias, 7 dias, bloqueio ligado, piso ligado, arrendamento e minoritários desligados, 5 pregões, exclusão de recuperação ligada e os setores Financeiro e Utilidade Pública.
3. CFG-03: IF um valor está fora da faixa THEN o sistema SHALL recusar com `422` e dizer qual é a faixa, sem salvar nenhum parâmetro.
4. CFG-04: WHEN o usuário salva parâmetros THEN a próxima leitura do universo SHALL usar os novos valores, sem reimportar dados.
5. CFG-05: WHEN o usuário escolhe o preset Amplo, Padrão ou Grandes THEN a tela SHALL preencher `minMarketCap` com R$ 300 milhões, R$ 1 bilhão ou R$ 5 bilhões.
6. CFG-06: WHEN o usuário digita um `minMarketCap` diferente dos presets THEN a tela SHALL mostrar o preset Personalizado.
7. CFG-07: WHEN o usuário usa "Restaurar padrões do livro" THEN o sistema SHALL voltar todos os valores ao padrão e a tela SHALL mostrar os valores restaurados.
8. CFG-08: WHILE um parâmetro difere do padrão a tela SHALL mostrar um aviso junto dele.
9. CFG-09: WHILE um setor está reincluído a tela SHALL mostrar "Diverge da metodologia do livro (p. 105)".
10. CFG-10: The system SHALL mostrar em cada parâmetro o padrão, a faixa permitida e a referência (livro ou "Adaptação B3").

**Independent Test**: Reincluir "Financeiro" faz os bancos deixarem de sair por setor; restaurar os padrões desfaz isso.

---

### P1: Tela do universo ⭐ MVP

**User Story**: Como investidor, quero ver quem ficou e quem saiu em uma data-base para auditar o filtro.

**Why P1**: RF-UNI-04 e o DoD da etapa pedem as duas listas.

**Acceptance Criteria**:

1. WEB-01: WHEN o usuário abre `/universo` THEN a tela SHALL mostrar a data-base, o total de elegíveis e o total de excluídas.
2. WEB-02: The system SHALL mostrar, em cada elegível, ticker, nome, setor, valor de mercado, liquidez, ROC, EY e marcações, em ordem alfabética de ticker.
3. WEB-03: WHEN o usuário escolhe uma data no campo de data-base THEN a tela SHALL recarregar as duas listas para essa data.
4. WEB-04: WHEN o usuário abre a lista de excluídas e escolhe um motivo no filtro THEN a tela SHALL mostrar só as excluídas com aquele motivo e os valores que causaram a exclusão.
5. WEB-05: WHEN a empresa tem `resultado_recente` THEN a tela SHALL mostrar um ícone com o tooltip "Resultado divulgado há N dias. O livro recomenda aguardar (p. 105)".
6. WEB-06: IF não há cotação importada THEN a tela SHALL mostrar um estado vazio com um link para `/dados`.
7. WEB-07: WHILE a lista carrega a tela SHALL mostrar um esqueleto.
8. WEB-08: IF a API responde com erro THEN a tela SHALL mostrar o `detail` em pt-BR e um botão "Tentar novamente", que refaz a leitura.
9. WEB-09: IF o filtro de motivo não encontra empresas THEN a tela SHALL mostrar "Nenhuma empresa excluída por este motivo".
10. WEB-10: The system SHALL mostrar o aviso legal na tela do universo e na tela de configurações.
11. WEB-11: WHEN o usuário abre `/configuracoes` THEN a tela SHALL carregar os parâmetros salvos, e o botão "Salvar" SHALL confirmar com uma mensagem.
12. WEB-12: The system SHALL mostrar as duas telas sem rolagem horizontal da página a 360 px e a 1280 px, com as listas rolando dentro do próprio contêiner.
13. WEB-13: The system SHALL incluir "Universo" e "Configurações" no menu do app shell.
14. WEB-14: WHEN a empresa tem `quantidade_acoes_suspeita` THEN a tela SHALL mostrar a marcação "Quantidade de ações suspeita".

**Independent Test**: Com MSW, cada estado aparece, e um teste E2E abre `/universo`, filtra por `baixa_liquidez`, muda um parâmetro e vê a lista mudar.

---

### P1: API ⭐ MVP

**User Story**: Como front-end e como a E3, quero um contrato estável para ler o universo e os parâmetros.

**Why P1**: A tela e as próximas etapas dependem desse contrato.

**Acceptance Criteria**:

1. API-01: WHEN recebe `GET /api/v1/universe?asOf=YYYY-MM-DD` THEN a API SHALL responder `200` com data-base, elegíveis e excluídas no formato de `@mf/contracts`, com decimais em `string`.
2. API-02: WHEN `asOf` é omitido THEN a API SHALL usar o último pregão importado.
3. API-03: IF `asOf` é uma data futura THEN a API SHALL responder `422` com o código `SCREENING_AS_OF_IN_FUTURE`.
4. API-04: IF `asOf` não está no formato `YYYY-MM-DD` THEN a API SHALL responder `400` em Problem Details.
5. API-05: IF não há cotação com data ≤ `asOf` THEN a API SHALL responder `422` com o código `SCREENING_NO_QUOTES`.
6. API-06: WHEN recebe `GET /api/v1/screening-parameters` THEN a API SHALL responder `200` com os valores, os padrões, as faixas e as referências.
7. API-07: WHEN recebe `PUT /api/v1/screening-parameters` válido THEN a API SHALL salvar e responder `200` com os novos valores.
8. API-08: WHEN recebe `POST /api/v1/screening-parameters/restore-defaults` THEN a API SHALL restaurar os padrões e responder `200`.
9. API-09: The system SHALL ler os dados de `market-data` só pela facade do `index.ts`, por meio de um adapter que implementa o port `FundamentalsProvider`.
10. API-10: WHEN o universo é calculado THEN o sistema SHALL registrar em log `asOf`, o número de elegíveis e de excluídas e a duração em ms.
11. API-11: WHEN recebe `GET /api/v1/universe` THEN a API SHALL devolver em `reasons` os 12 motivos, com código e texto, mesmo os sem empresa.
12. ARCH-08: `<context>.module.ts` SHALL poder importar `modules/<outro>/index.ts`, e controller, domínio e application SHALL continuar proibidos.

**Independent Test**: Um teste de integração importa fixtures e lê o universo pelo endpoint em um SQLite temporário.

---

### P1: Prova com dados reais e conferência ⭐ MVP

**User Story**: Como investidor, quero os números conferidos contra as fontes oficiais antes de confiar neles.

**Why P1**: RNF-PRE-04 e o DoD da etapa. Na E1, as anomalias só apareceram com os arquivos reais.

**Acceptance Criteria**:

1. CHK-01: WHEN a prova roda sobre uma cópia de `data/app.db` THEN o relatório `real-proof.md` SHALL registrar elegíveis e excluídas por motivo para 2026-10-30.
2. CHK-02: The real proof SHALL mostrar Ambev e Vale com valor de mercado acima de R$ 100 bilhões, e CSN e Klabin fora dos motivos `sem_ticker_acao` e `dados_incompletos`.
3. CHK-03: The real proof SHALL medir o tempo do cálculo, em comparação com o limite de 5 s da RNF-DES-01.
4. CHK-04: WHEN o script independente roda sobre `data/raw` THEN o relatório `conferencia-10-empresas.md` SHALL comparar EBIT LTM, imobilizado e dívida de 10 empresas, com diferença esperada de 0.
5. CHK-05: The report SHALL ter uma coluna de valor de mercado da B3 preenchida pelo usuário, com a diferença calculada e o limite de 1%.
6. CHK-06: IF o usuário não preencheu o relatório THEN a E2 SHALL ficar registrada como aberta em `07-rastreabilidade.md`.

**Independent Test**: Reexecutar a prova gera os mesmos números.

---

### P1: Documentos ⭐ MVP

**User Story**: Como mantenedor, quero os documentos normativos iguais ao código para que a especificação continue sendo a fonte da verdade.

**Why P1**: AD-005, AD-006 e AD-007 mudam regras do doc 03.

**Acceptance Criteria**:

1. DOC-01: WHEN a E2 termina THEN o doc 03 SHALL descrever as regras de AD-005 (§2.3), AD-006 (§0) e AD-007 (§1.1), marcadas como [Adaptação B3].
2. DOC-02: WHEN a E2 termina THEN `07-rastreabilidade.md` SHALL mostrar o status de RF-UNI-01 a 05, RF-IND-01 a 04, RF-CFG-01, RNF-PRE-01, 03, 04 e RNF-QUA-01, 02.
3. DOC-03: The system SHALL ter cobertura ≥ 90% de linhas e branches em `domain/` de `screening` e nos novos arquivos de domínio de `market-data`.

**Independent Test**: O relatório de cobertura e a leitura dos documentos.

---

## Edge Cases

- IF a empresa tem PL ≤ 0 e não negociou na janela THEN o sistema SHALL manter a quantidade informada, sem inferência.
- IF as ações em circulação somam zero THEN o sistema SHALL excluir com `dados_incompletos`.
- WHEN um ticker tem cotação no pregão sem volume THEN o sistema SHALL contar o volume daquele pregão como zero.
- WHEN a liquidez ou o valor de mercado é exatamente igual ao mínimo THEN o sistema SHALL manter a empresa, porque a regra é `≥`.
- WHEN `referenceDate` é exatamente `asOf − maxStatementAgeDays` THEN o sistema SHALL considerar a demonstração atual, porque a regra é `≥`.
- WHEN `asOf − receivedAt` é exatamente `recentResultsDays` THEN o sistema SHALL marcar `resultado_recente`, porque a regra é `≤`.
- WHEN o último negócio tem exatamente `maxSessionsWithoutTrade` pregões de atraso THEN o sistema SHALL considerar o preço válido.

**Dimensões implícitas:**

| Dimension | Resolution |
| --------- | ---------- |
| Input validation & bounds | API-03 a API-05, CFG-03 |
| Failure / partial-failure | CFG-03 não salva parcialmente; WEB-08 |
| Idempotency / retry | PIT-07; `PUT` substitui os parâmetros |
| Auth & rate limits | N/A because a autenticação é E5 e a aplicação é local |
| Concurrency / ordering | N/A because há um usuário, e o último `PUT` vence |
| Data lifecycle | N/A because nada é calculado e guardado até a E3; os parâmetros são uma linha só |
| Observability | API-10 |
| External-dependency failure | N/A because a E2 só lê a base local |
| State-transition integrity | N/A because a E2 não tem máquina de estados |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| PIT-01 | P1: Fundamentos point-in-time (RNF-PRE-03) | Design | Pending |
| PIT-02 | P1: Fundamentos point-in-time (RNF-PRE-03) | Design | Pending |
| PIT-03 | P1: Fundamentos point-in-time (RNF-PRE-03) | Design | Pending |
| PIT-04 | P1: Fundamentos point-in-time (RNF-PRE-03) | Design | Pending |
| PIT-05 | P1: Fundamentos point-in-time (RNF-PRE-03) | Design | Pending |
| PIT-06 | P1: Fundamentos point-in-time (RNF-PRE-03) | Design | Pending |
| PIT-07 | P1: Fundamentos point-in-time (RNF-PRE-03) | Design | Pending |
| TKR-01 | P1: Correção de tickers (AD-007) | Design | Pending |
| TKR-02 | P1: Correção de tickers (AD-007) | Design | Pending |
| TKR-03 | P1: Correção de tickers (AD-007) | Design | Pending |
| TKR-04 | P1: Correção de tickers (AD-007) | Design | Pending |
| TKR-05 | P1: Correção de tickers (AD-007) | Design | Pending |
| IND-01 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-02 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-03 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-04 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-05 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-06 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-07 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-08 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-09 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-10 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-11 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-12 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-13 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-14 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-15 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-16 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| IND-17 | P1: Indicadores (RF-IND-01 a 04, RNF-PRE-01) | Design | Pending |
| UNI-01 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-02 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-03 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-04 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-05 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-06 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-07 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-08 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-09 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-10 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-11 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-12 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-13 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-14 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-15 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-16 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-17 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-18 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-19 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-20 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| UNI-21 | P1: Filtros do universo (RF-UNI-01 a 05) | Design | Pending |
| CFG-01 | P1: Parâmetros (RF-CFG-01, RF-UNI-02, RF-UNI-03) | Design | Pending |
| CFG-02 | P1: Parâmetros (RF-CFG-01, RF-UNI-02, RF-UNI-03) | Design | Pending |
| CFG-03 | P1: Parâmetros (RF-CFG-01, RF-UNI-02, RF-UNI-03) | Design | Pending |
| CFG-04 | P1: Parâmetros (RF-CFG-01, RF-UNI-02, RF-UNI-03) | Design | Pending |
| CFG-05 | P1: Parâmetros (RF-CFG-01, RF-UNI-02, RF-UNI-03) | Design | Pending |
| CFG-06 | P1: Parâmetros (RF-CFG-01, RF-UNI-02, RF-UNI-03) | Design | Pending |
| CFG-07 | P1: Parâmetros (RF-CFG-01, RF-UNI-02, RF-UNI-03) | Design | Pending |
| CFG-08 | P1: Parâmetros (RF-CFG-01, RF-UNI-02, RF-UNI-03) | Design | Pending |
| CFG-09 | P1: Parâmetros (RF-CFG-01, RF-UNI-02, RF-UNI-03) | Design | Pending |
| CFG-10 | P1: Parâmetros (RF-CFG-01, RF-UNI-02, RF-UNI-03) | Design | Pending |
| WEB-01 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| WEB-02 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| WEB-03 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| WEB-04 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| WEB-05 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| WEB-06 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| WEB-07 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| WEB-08 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| WEB-09 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| WEB-10 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| WEB-11 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| WEB-12 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| WEB-13 | P1: Tela do universo (RF-UNI-04, RF-UNI-05) | Design | Pending |
| API-01 | P1: API | Design | Pending |
| API-02 | P1: API | Design | Pending |
| API-03 | P1: API | Design | Pending |
| API-04 | P1: API | Design | Pending |
| API-05 | P1: API | Design | Pending |
| API-06 | P1: API | Design | Pending |
| API-07 | P1: API | Design | Pending |
| API-08 | P1: API | Design | Pending |
| API-09 | P1: API | Design | Pending |
| API-10 | P1: API | Design | Pending |
| API-11 | P1: API (achado do Verifier) | Design | Pending |
| ARCH-08 | P1: API (achado do Verifier) | Design | Pending |
| CHK-01 | P1: Prova real e conferência (RNF-PRE-04) | Design | Pending |
| CHK-02 | P1: Prova real e conferência (RNF-PRE-04) | Design | Pending |
| CHK-03 | P1: Prova real e conferência (RNF-PRE-04) | Design | Pending |
| CHK-04 | P1: Prova real e conferência (RNF-PRE-04) | Design | Pending |
| CHK-05 | P1: Prova real e conferência (RNF-PRE-04) | Design | Pending |
| CHK-06 | P1: Prova real e conferência (RNF-PRE-04) | Design | Pending |
| DOC-01 | P1: Documentos (RNF-QUA-01, RNF-QUA-02) | Design | Pending |
| DOC-02 | P1: Documentos (RNF-QUA-01, RNF-QUA-02) | Design | Pending |
| DOC-03 | P1: Documentos (RNF-QUA-01, RNF-QUA-02) | Design | Pending |
| UNI-22 | P1: Filtros do universo (AD-009) | Design | Pending |
| UNI-23 | P1: Filtros do universo (AD-009) | Design | Pending |
| UNI-24 | P1: Filtros do universo (AD-009) | Design | Pending |
| UNI-25 | P1: Filtros do universo (AD-009) | Design | Pending |
| UNI-26 | P1: Filtros do universo (achado do Verifier) | Design | Pending |
| IND-18 | P1: Indicadores (AD-010) | Design | Pending |
| TKR-06 | P1: Correção de tickers (AD-009) | Design | Pending |
| WEB-14 | P1: Tela do universo (AD-010) | Design | Pending |

**Coverage:** 102 total, 0 mapped to tasks, 102 unmapped (Tasks ainda não existe).

---

## Sources

- `docs/requisitos/03-especificacao-dos-calculos.md` §0, §1, §2.1–2.4 - fórmulas e filtros normativos
- `docs/requisitos/04-requisitos-funcionais.md` - RF-UNI-*, RF-IND-01 a 04, RF-CFG-01
- `docs/requisitos/05-requisitos-nao-funcionais.md` - RNF-PRE-01, 03, 04; RNF-QUA-01, 02
- `docs/requisitos/06-etapas-de-implementacao.md` §E2 - entregáveis e DoD
- `.specs/STATE.md` AD-004 a AD-010 - decisões sobre os dados reais
- `data/app.db` e `data/raw` em 2026-10-31 - medições citadas nesta spec

---

## Success Criteria

- [ ] `/universo` mostra elegíveis e excluídas para 2026-10-30, com Ambev, Vale, CSN e Klabin avaliadas corretamente.
- [ ] Os testes de referência e de point-in-time passam, com cobertura de domínio ≥ 90%.
- [ ] O relatório das 10 empresas fecha com diferença 0 nas contas CVM e < 1% no valor de mercado.
