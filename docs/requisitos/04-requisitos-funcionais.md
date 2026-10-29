# 04 — Requisitos Funcionais

Formato de cada requisito:

> **RF-XXX-NN — Título** · Prioridade · Etapa · Ref. livro
> Descrição normativa ("O sistema deve…").
> **Critérios de aceite** verificáveis (CA).

As fórmulas e parâmetros citados estão definidos em [03-especificacao-dos-calculos.md](03-especificacao-dos-calculos.md), e as fontes em [02-fontes-de-dados.md](02-fontes-de-dados.md).

## Módulos

| Sigla | Módulo | Etapa |
|---|---|---|
| ING | Ingestão de dados (download automático e upload) | E1 |
| UNI | Universo e filtros | E2 |
| IND | Cálculo de indicadores | E2 |
| RNK | Ranking da Fórmula Mágica | E3 |
| CAR | Recomendação de carteira | E4 |
| REV | Calendário de revisão e lembretes | E4 |
| ACO | Acompanhamento da carteira real | E5 |
| EDU | Conteúdo educativo e alertas de disciplina | E3–E5 |
| BKT | Backtest e estudo por decis | E6 |
| ALT | Modo alternativo ROA + P/L | E7 |
| CFG | Configuração | E2–E4 |
| EXP | Exportação | E3–E5 |

---

## ING — Ingestão de dados

**RF-ING-01 — Download automático das demonstrações da CVM** · M · E1 · nota 48 (p. 148)
O sistema deve baixar os arquivos `itr_cia_aberta_<ANO>.zip` e `dfp_cia_aberta_<ANO>.zip` do ano corrente e dos 2 anos anteriores, e extrair DRE, BPA, BPP (consolidado e individual), `composicao_capital` e o índice de documentos.
- CA1: com rede disponível, um comando ou botão "Atualizar dados" baixa e importa os 6 arquivos sem intervenção.
- CA2: o download é **condicional** (cabeçalhos `ETag`/`Last-Modified`, ou tamanho e data do diretório) e não baixa de novo um arquivo que não mudou.
- CA3: os valores são normalizados para reais (`ESCALA_MOEDA`), só a maior `VERSAO` fica vigente e as versões anteriores são guardadas com seu `DT_RECEB`.
- CA4: falhas de rede geram erro amigável sugerindo o upload manual (RF-ING-07), com os links.

**RF-ING-02 — Download do cadastro de companhias da CVM** · M · E1 · nota 11 (p. 139)
O sistema deve baixar `cad_cia_aberta.csv` e manter CNPJ, código CVM, nome, setor (`SETOR_ATIV`), situação e mercado.
- CA1: depois da importação, a tabela de empresas tem todas as linhas com `TP_MERC = BOLSA`, incluindo as canceladas (necessárias para o backtest).

**RF-ING-03 — Download dos tickers (FCA)** · M · E1 · p. 105, nota 47
O sistema deve importar `fca_cia_aberta_valor_mobiliario_<ANO>.csv` e associar cada CNPJ aos seus tickers, à classe (ON/PN/UNIT/BDR) e ao segmento de listagem.
- CA1: `WEGE3` fica associado ao CNPJ `84.429.695/0001-11`, classe ON, segmento Novo Mercado.
- CA2: tickers com `Data_Fim_Negociacao` preenchida ficam inativos.

**RF-ING-04 — Download das cotações B3 (COTAHIST)** · M · E1 · nota 48
O sistema deve baixar e interpretar arquivos COTAHIST anuais, mensais e diários, guardando, por ticker e pregão, preço de fechamento (`PREULT/FATCOT`), volume financeiro, número de negócios, quantidade, `ESPECI` e ISIN. Só entram registros `TIPREG=01`, `TPMERC=010` e `CODBDI=02`.
- CA1: o parser lê o arquivo `COTAHIST_D27102026.ZIP` e retorna WEGE3 = R$ 46,16 e volume R$ 1.003.920.441,00.
- CA2: a carga inicial usa o arquivo anual, e as atualizações usam os diários faltantes desde o último pregão importado.
- CA3: reimportar o mesmo pregão é idempotente (sem duplicatas).

**RF-ING-05 — Download do CDI (Banco Central)** · M · E1
O sistema deve obter a série SGS 12 (CDI diário) desde a data mais antiga necessária, paginando em intervalos de até 10 anos.
- CA1: o CDI acumulado de um período bate com a calculadora do BCB, com tolerância de 0,01 p.p.

**RF-ING-06 — Importação do Ibovespa** · M · E1 · p. 53
O sistema deve aceitar o CSV de estatísticas históricas do Ibovespa da B3 (upload) e guardar o fechamento diário.
- CA1: a importação de um ano completo resulta em um ponto por pregão daquele ano.

**RF-ING-07 — Upload manual de arquivos oficiais** · M · E1
O sistema deve ter uma tela de importação que aceite, por arrastar e soltar ou por seleção, os mesmos arquivos de RF-ING-01 a 06 e a planilha de classificação setorial da B3. Deve identificar o tipo automaticamente pelo nome e pelo cabeçalho.
- CA1: a tela mostra o passo a passo com os **links clicáveis** de [02 §7](02-fontes-de-dados.md#7-procedimento-de-upload-manual-passo-a-passo-para-o-usuário).
- CA2: antes de confirmar, aparece uma prévia: tipo detectado, período coberto, nº de empresas ou tickers e alertas de validação.
- CA3: um arquivo inválido (layout desconhecido, codificação errada, ZIP corrompido) é rejeitado com uma mensagem específica, sem alterar a base.
- CA4: o upload produz o mesmo resultado que o download automático do mesmo arquivo (teste de equivalência).

**RF-ING-08 — Upload de CSV genérico de indicadores (fonte secundária)** · C · E7 · nota 44 (p. 147)
O sistema pode aceitar um CSV no formato `ticker;ebit_ltm;capital_tangivel;valor_mercado;divida_liquida;liquidez_media` ou, alternativamente, `ticker;ev_ebit;roic;liquidez_media;valor_mercado` (exportações de Fundamentus ou Status Invest) para gerar um ranking.
- CA1: rankings gerados com essa fonte ficam marcados como "fonte externa, metodologia do provedor" e nunca se misturam com os rankings de fonte oficial.

**RF-ING-09 — Registro de importações** · M · E1
O sistema deve registrar cada importação: fonte, arquivo, hash, data e hora, nº de registros, versão do parser e resultado.
- CA1: a tela "Dados" mostra a data do último pregão, do último ITR/DFP importado e do cadastro, além de um alerta se algum estiver desatualizado (cotação com mais de 5 pregões, demonstrações depois do prazo CVM sem nova importação).

**RF-ING-10 — Agendamento de atualização** · S · E1
O sistema deveria executar automaticamente: cotações diárias (dias úteis, após as 21h), CDI diário e demonstrações semanais, com reforço nas janelas de prazo da CVM.
- CA1: o agendamento é configurável e pode ser desligado.

---

## UNI — Universo e filtros

**RF-UNI-01 — Montagem do universo** · M · E2 · p. 51, p. 105, nota 48
O sistema deve aplicar os filtros U1–U10 de [03 §1.1](03-especificacao-dos-calculos.md#11-filtros-básicos) para uma `data_base`, gerando a lista de empresas elegíveis.
- CA1: cada empresa aparece no máximo uma vez, com o ticker representativo (maior liquidez).
- CA2: BDRs, bancos, seguradoras, empresas de energia elétrica e de saneamento ficam fora com os parâmetros padrão.

**RF-UNI-02 — Exclusão setorial configurável** · M · E2 · p. 105
O sistema deve usar a classificação setorial B3 quando importada e, na falta dela, o `SETOR_ATIV` da CVM com o mapeamento de [03 §1.2](03-especificacao-dos-calculos.md#12-exclusões-setoriais).
- CA1: o usuário pode reincluir um setor, e a tela mostra o aviso "Diverge da metodologia do livro (p. 105)".

**RF-UNI-03 — Filtros de liquidez e tamanho** · M · E2 · p. 56, p. 103–104, nota 48
O sistema deve oferecer os presets de valor de mercado (Amplo, Padrão, Grandes, Personalizado) e o parâmetro de liquidez mínima.
- CA1: mudar o preset recalcula o universo e o ranking sem reimportar dados.

**RF-UNI-04 — Lista de excluídas com motivo** · M · E2
O sistema deve exibir as empresas excluídas com o motivo (código e texto) e os valores que causaram a exclusão.
- CA1: é possível filtrar por motivo. Exemplo: todas as `baixa_liquidez`, com o volume médio de cada uma.

**RF-UNI-05 — Marcação de resultado recente** · S · E2 · p. 105
O sistema deveria marcar as empresas cujo documento vigente foi entregue há 7 dias ou menos e, com o bloqueio ativo, impedir que sejam escolhidas para compra naquela data.
- CA1: a marcação aparece no ranking com um ícone e o tooltip "Resultado divulgado há N dias. O livro recomenda aguardar (p. 105)".

---

## IND — Indicadores

**RF-IND-01 — EBIT LTM** · M · E2 · p. 123, nota 48
O sistema deve calcular o EBIT dos últimos 12 meses conforme [03 §2.1](03-especificacao-dos-calculos.md#21-ebit-ltm).
- CA1: testes cobrem os 4 casos (DFP, ITR 1T, 2T e 3T) com valores fixos de empresas reais.

**RF-IND-02 — Retorno sobre o Capital (ROC)** · M · E2 · p. 123–124
O sistema deve calcular o CGL, o capital tangível e o ROC conforme [03 §2.2](03-especificacao-dos-calculos.md#22-retorno-sobre-o-capital-roc), excluindo intangíveis.
- CA1: os valores intermediários (CGL, CT) ficam guardados e são exibidos no detalhe da empresa.

**RF-IND-03 — Valor de mercado** · M · E2 · nota 50
O sistema deve calcular o VM somando as classes ON e PN, sem ações em tesouraria, conforme [03 §2.3](03-especificacao-dos-calculos.md#23-valor-de-mercado-vm).
- CA1: para uma empresa com ON e PN (por exemplo, PETR3/PETR4), o VM usa o preço de cada classe.

**RF-IND-04 — EV e Earnings Yield** · M · E2 · p. 124–126
O sistema deve calcular a dívida líquida, o EV e o EY conforme [03 §2.4](03-especificacao-dos-calculos.md#24-valor-da-empresa-ev-e-rendimento-de-resultado-ey).
- CA1: o exemplo das Companhias A e B da p. 126 (EV = 60 e EBIT = 10 nas duas) gera EY idêntico de 16,67% num teste unitário.

**RF-IND-05 — Detalhe auditável do cálculo** · M · E3
O sistema deve mostrar, para cada empresa, a "memória de cálculo": contas CVM usadas (código, descrição, valor, documento, `DT_REFER`, `VERSAO`, `DT_RECEB`), preço e data, e cada passo da fórmula.
- CA1: cada valor tem um link para o documento original na CVM (`LINK_DOC`).

---

## RNK — Ranking

**RF-RNK-01 — Cálculo do ranking** · M · E3 · p. 51–52, nota 13
O sistema deve gerar o ranking conforme [03 §3](03-especificacao-dos-calculos.md#3-ranking-fórmula-mágica): posição em ROC, posição em EY, pontuação = soma, ordenação crescente e desempates definidos.
- CA1: os dois casos de teste de [03 §3](03-especificacao-dos-calculos.md#3-ranking-fórmula-mágica) passam.
- CA2: empresas com EBIT ≤ 0 aparecem com a marcação "Não elegível para compra".

**RF-RNK-02 — Tela de ranking** · M · E3
O sistema deve exibir uma tabela com: posição final, ticker, nome, setor, ROC, EY, pos_ROC, pos_EY, pontuação, decil, valor de mercado, liquidez e marcações. A tabela deve ter ordenação, busca e paginação.
- CA1: as 30 primeiras elegíveis aparecem destacadas como "Top 30".
- CA2: o cabeçalho mostra a `data_base`, os parâmetros usados e o tamanho do universo.

**RF-RNK-03 — Snapshots de ranking** · M · E3
O sistema deve salvar cada ranking calculado como um snapshot imutável (data-base, parâmetros, versão do algoritmo, linhas).
- CA1: recalcular com os mesmos dados e parâmetros gera um resultado idêntico (determinismo).
- CA2: é possível comparar dois snapshots e ver quem entrou, quem saiu e quem subiu ou desceu.

**RF-RNK-04 — Histórico de posição de uma empresa** · S · E3
O sistema deveria mostrar a evolução da posição de uma empresa ao longo dos snapshots.

---

## CAR — Recomendação de carteira

**RF-CAR-01 — Criação do plano de carteira** · M · E4 · p. 102–104
O sistema deve permitir criar um plano informando `capital_total`, `n_acoes_alvo` (20–30), `intervalo_lotes_meses` (2 ou 3), `data_inicio` e regime fiscal (Brasil ou EUA didático).
- CA1: combinações inválidas, conforme a tabela de [03 §4.2](03-especificacao-dos-calculos.md#42-número-e-tamanho-dos-lotes), são rejeitadas com explicação e sugestão de ajuste.
- CA2: o formulário exibe o texto de apoio "O livro recomenda manter 20 a 30 ações (p. 102), comprando 5 a 7 a cada 2–3 meses (p. 104)".

**RF-CAR-02 — Cronograma de lotes** · M · E4 · p. 103–104 (Passos 4–5)
Ao criar o plano, o sistema deve gerar os L lotes com data prevista, nº de ações e capital alocado, conforme [03 §4.2](03-especificacao-dos-calculos.md#42-número-e-tamanho-dos-lotes).
- CA1: com N = 30, k = 2 e capital de R$ 100.000, são gerados 5 lotes de 6 ações e R$ 20.000 cada, nos meses 0, 2, 4, 6 e 8.
- CA2: com N = 28, k = 3, são gerados 4 lotes de 7 ações e 25% do capital cada, nos meses 0, 3, 6 e 9.

**RF-CAR-03 — Recomendação do lote atual** · M · E4 · p. 104 (Passo 4), p. 109–110
Quando a data de um lote chegar (ou o usuário pedir "gerar recomendação do lote"), o sistema deve selecionar as ações conforme [03 §4.3](03-especificacao-dos-calculos.md#43-seleção-das-ações-de-um-lote) e sugerir quantidades conforme [03 §4.4](03-especificacao-dos-calculos.md#44-quantidades-sugeridas).
- CA1: nenhuma empresa já presente na carteira ativa é recomendada de novo.
- CA2: a recomendação mostra ticker, posição no ranking, preço de referência e data, quantidade sugerida, valor e sobra de caixa.
- CA3: a recomendação fica vinculada ao snapshot de ranking usado.

**RF-CAR-04 — Confirmação de compras executadas** · M · E4
O sistema deve permitir que o usuário registre, para cada recomendação, a compra efetivamente feita: data, quantidade, preço médio e custos. Também deve aceitar "não comprei".
- CA1: só as compras confirmadas entram na carteira ativa e geram data de venda prevista.
- CA2: é possível confirmar o lote inteiro com os valores sugeridos em um clique e editar depois.

**RF-CAR-05 — Recomendação de vendas e reposições** · M · E4 · p. 104 (Passo 6)
No aniversário de um lote, o sistema deve recomendar, para cada posição, **"Vender"** ou **"Manter por mais 12 meses"** (se `manter_se_ainda_no_topo` estiver ativo e a ação seria recomprada) e recomendar as **reposições**, conforme [03 §4.5](03-especificacao-dos-calculos.md#45-vendas-reposições-e-datas-de-revisão).
- CA1: depois das reposições, o número de posições ativas volta ao tamanho anterior.
- CA2: o capital das reposições = valor estimado das vendas + `aporte_adicional_por_reposicao`.

**RF-CAR-06 — Sugestão de repartição para a isenção de R$ 20 mil** · S · E4 · nota 43 (p. 147)
No regime Brasil, o sistema deveria aplicar a regra de [03 §4.5](03-especificacao-dos-calculos.md#45-vendas-reposições-e-datas-de-revisão) e sugerir repartir vendas entre meses quando isso mantiver cada mês dentro da isenção.
- CA1: a sugestão mostra a economia estimada e o texto "Sugestão opcional: não altera a metodologia do livro".

**RF-CAR-07 — Desvios do plano** · M · E4 · p. 109–110
Se o usuário pular uma ação recomendada ou comprar uma ação fora da recomendação, o sistema deve registrar o desvio e mostrar o alerta: *"O livro desaconselha escolher a dedo entre as ações da lista: a maioria parece desfavorecida no momento da compra, e é isso que cria a oportunidade (p. 109–110)."*
- CA1: a tela da carteira mostra a contagem de desvios.
- CA2: ao pular, o sistema oferece a próxima ação do ranking como substituta.

**RF-CAR-08 — Múltiplos planos** · C · E5
O sistema pode manter mais de um plano, por exemplo um por conta (corretora ou previdência, nota 35).

---

## REV — Calendário de revisão

**RF-REV-01 — Geração do calendário** · M · E4 · p. 104, p. 79–80
O sistema deve gerar e manter os eventos `COMPRA_LOTE`, `VENDA_REPOSICAO`, `ATUALIZAR_DADOS`, `REVISAO_COMPROMISSO`, `FIM_HORIZONTE_MINIMO` e `DARF`, conforme [03 §4.6](03-especificacao-dos-calculos.md#46-calendário-de-revisão).
- CA1: confirmar uma compra cria automaticamente o `VENDA_REPOSICAO` correspondente, 12 meses depois, ajustado para dia útil.
- CA2: o calendário considera os feriados da B3 (lista configurável por ano).

**RF-REV-02 — Próxima revisão recomendada** · M · E4
A tela inicial deve destacar a **próxima data de ação** (próximo `COMPRA_LOTE` ou `VENDA_REPOSICAO`), com contagem regressiva e o que deve ser feito nela.
- CA1: com o plano em dia e sem eventos pendentes, a tela mostra "Nada a fazer até DD/MM/AAAA", sem gráficos de desempenho de curto prazo em destaque (RF-REV-05).

**RF-REV-03 — Lembretes de atualização de dados** · M · E4
O sistema deve lembrar o usuário de atualizar os dados nas janelas pós-prazo CVM e **antes de cada evento de compra ou venda** (se a base tiver mais de 5 pregões de atraso).
- CA1: gerar a recomendação de um lote com dados desatualizados exige confirmação explícita.

**RF-REV-04 — Notificações** · S · E4
O sistema deveria notificar os eventos com antecedência configurável (padrão: 3 dias úteis) por notificação no aplicativo e, opcionalmente, por e-mail (SMTP configurado pelo usuário).
- CA1: é possível exportar o calendário em `.ics` (RF-EXP-03).

**RF-REV-05 — Postura "não acompanhe demais"** · S · E4 · p. 120, p. 80
O sistema deveria exibir o desempenho de curto prazo (diário ou mensal) apenas sob demanda, numa aba secundária, e destacar a visão de 3 anos.
- CA1: a tela inicial não exibe variação diária da carteira.

**RF-REV-06 — Revisão anual de compromisso** · S · E4 · p. 104 (Passo 7), p. 68
No evento `REVISAO_COMPROMISSO`, o sistema deveria mostrar um resumo do ano (aderência ao plano, desvios, desempenho contra benchmarks) e o lembrete do horizonte mínimo de 3–5 anos.

---

## ACO — Acompanhamento

**RF-ACO-01 — Posições e histórico** · M · E5
O sistema deve listar as posições ativas (ticker, lote, data de compra, quantidade, preço médio, preço atual, resultado, data de venda prevista e dias restantes) e as encerradas.

**RF-ACO-02 — Lançamento de proventos e eventos** · S · E5
O sistema deveria permitir lançar dividendos e JCP recebidos, desdobramentos e grupamentos (com ajuste de quantidade e preço médio).

**RF-ACO-03 — Desempenho contra benchmarks** · M · E5 · p. 53, p. 79–80, p. 111
O sistema deve calcular TWR e XIRR da carteira e compará-los com o Ibovespa e o CDI usando o mesmo fluxo de caixa, conforme [03 §5](03-especificacao-dos-calculos.md#5-desempenho).
- CA1: o painel mostra lado a lado "Bater o mercado" (vs. Ibovespa) e "Ganhar dinheiro" (vs. CDI e retorno absoluto), reforçando a distinção da p. 111.

**RF-ACO-04 — Aderência ao plano** · S · E5
O sistema deveria medir a aderência: % de recomendações executadas, atrasos em relação às datas e nº de desvios.

---

## EDU — Educação e disciplina

**RF-EDU-01 — Explicações contextuais** · S · E3 · Cap. 5–6
Cada indicador e conceito na interface deveria ter um tooltip ou painel "Por quê?" com uma explicação curta e a referência à página do livro (ex.: ROC → p. 45–46 e p. 123).

**RF-EDU-02 — Alerta de expectativas** · M · E4 · p. 68, p. 78, p. 109, p. 111, nota 24
Ao criar um plano, o sistema deve exibir e exigir a confirmação de um termo de ciência com os pontos: (1) a estratégia pode ficar abaixo do mercado por anos; (2) só cerca de metade das ações escolhidas bate o mercado individualmente; (3) bater o mercado não é o mesmo que ganhar dinheiro; (4) o compromisso mínimo é de 3 a 5 anos; (5) os resultados do livro são dos EUA (1988–2009) e não garantem resultados na B3.
- CA1: o plano não é criado sem o aceite, e o aceite fica guardado com a data.

**RF-EDU-03 — Alerta em períodos de desempenho inferior** · S · E5 · p. 115, p. 68
Quando a carteira ficar abaixo do Ibovespa em 12 meses móveis, o sistema deveria exibir uma mensagem de contexto: "Entre 1999 e 2009, mesmo batendo o mercado em mais de 14% ao ano, a fórmula teve quase 4 anos de desempenho inferior (p. 115)."

**RF-EDU-04 — Aviso legal** · M · E3
Todas as telas com ranking ou recomendação devem exibir o aviso de RNF-LEG-01.

---

## BKT — Backtest

**RF-BKT-01 — Backtest point-in-time** · M · E6 · nota 10, nota 17, nota 19
O sistema deve executar o backtest conforme [03 §6](03-especificacao-dos-calculos.md#6-backtest-etapa-6) entre duas datas escolhidas, com os parâmetros do universo e do plano.
- CA1: nenhum dado com `DT_RECEB` posterior à data simulada é usado (teste automatizado de vazamento).

**RF-BKT-02 — Tratamento de eventos corporativos** · M · E6
O sistema deve ajustar as séries de preço por desdobramentos e grupamentos conforme [03 §6](03-especificacao-dos-calculos.md#6-backtest-etapa-6).
- CA1: um desdobramento conhecido (caso de teste com empresa real) não gera retorno espúrio.

**RF-BKT-03 — Estudo por decis** · S · E6 · p. 58–59, p. 116–117
O sistema deveria gerar a tabela "Retorno anual por grupo (1 a 10)" para a B3, no formato das Tabelas 7.2 e A.2, com um gráfico de barras.

**RF-BKT-04 — Relatório do backtest** · M · E6 · p. 53, p. 78
O sistema deve exibir: retorno ano a ano (formato da Tabela 6.1) da fórmula, do Ibovespa, da média igualmente ponderada do universo e do CDI; CAGR; volatilidade; máximo drawdown; % de janelas de 12 e 36 meses acima do Ibovespa; e a pior janela de 36 meses.
- CA1: o relatório informa as limitações (somente preço, custos considerados, período, nº de empresas por ano).

---

## ALT — Modo alternativo (Opção 2 do livro)

**RF-ALT-01 — Ranking ROA + P/L** · C · E7 · p. 105, nota 45
O sistema pode gerar uma lista pelo método alternativo: ROA ≥ 25% (ou ROE), exclusão de P/L ≤ 5, ordenação por P/L crescente, com os mesmos filtros de universo, conforme [03 §2.5](03-especificacao-dos-calculos.md#25-indicadores-do-modo-alternativo-opção-2-do-livro-p-105).
- CA1: o modo fica claramente identificado como "Aproximação, Opção 2 do livro".

**RF-ALT-02 — Comparação entre métodos** · C · E7
O sistema pode mostrar a interseção entre o Top 30 do método principal e o do alternativo.

---

## CFG — Configuração

**RF-CFG-01 — Parâmetros com valores padrão do livro** · M · E2
Todos os parâmetros de [03](03-especificacao-dos-calculos.md) devem ser editáveis numa tela de configuração, com o valor padrão, a faixa permitida e a referência (livro ou "Adaptação B3").
- CA1: um botão "Restaurar padrões do livro" volta todos os valores ao padrão.
- CA2: alterar um parâmetro que diverge do livro mostra um aviso.

**RF-CFG-02 — Feriados B3** · M · E4
O sistema deve manter um calendário de feriados da B3, pré-carregado para o ano corrente e o seguinte e editável.

---

## EXP — Exportação

**RF-EXP-01 — Exportar ranking** · M · E3
O sistema deve exportar o ranking em CSV e XLSX, com todas as colunas e a memória de cálculo resumida.

**RF-EXP-02 — Exportar recomendação de lote** · M · E4
O sistema deve exportar a lista de compras ou vendas do lote (ticker, quantidade, preço de referência) em CSV e PDF para conferência na corretora.

**RF-EXP-03 — Exportar calendário** · S · E4
O sistema deveria exportar os eventos de revisão em `.ics` (iCalendar), compatível com Google Calendar e Outlook.

**RF-EXP-04 — Backup e restauração** · M · E5
O sistema deve permitir exportar e importar o banco do usuário (planos, operações, configurações) num único arquivo.
