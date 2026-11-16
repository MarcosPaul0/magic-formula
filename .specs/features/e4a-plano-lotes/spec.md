# E4a — Plano de carteira e lotes Specification

**Approved**: 2026-11-16 - user: "approved"

## Problem Statement

A E3 entrega o ranking, mas o usuário ainda não sabe **o que comprar, quanto e quando**. O livro manda comprar de 5 a 7 das mais bem classificadas a cada 2 ou 3 meses até ter 20 a 30 ações (p. 104, Passos 4 e 5), sem escolher a dedo (p. 109–110). A E4a transforma o ranking num plano: cria o plano com o termo de ciência, gera o cronograma de lotes em dias úteis da B3, recomenda as ações e as quantidades de cada lote, registra as compras feitas e os desvios, e exporta a lista de compras. A E4b (AD-012) cuida das vendas no aniversário, do calendário e da tela inicial.

## Goals

- [ ] Os cenários de aceite de RF-CAR-02 passam: N = 30, k = 2, R$ 100.000 → 5 lotes de 6 ações e R$ 20.000 nos meses 0, 2, 4, 6 e 8; N = 28, k = 3 → 4 lotes de 7 ações e 25% nos meses 0, 3, 6 e 9 (DoD da E4).
- [ ] O usuário cria o plano, gera a recomendação do lote 1, confirma as compras e vê as posições ativas com data de venda prevista, em no máximo 3 telas (RNF-USA-05).
- [ ] Nenhuma empresa da carteira ativa é recomendada de novo, e nenhuma com EBIT ≤ 0 é recomendada (invariante de AGENTS.md).
- [ ] A lista de compras do lote sai em CSV e PDF, com o aviso legal (RF-EXP-02, RNF-LEG-01).

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Vendas, "Manter por mais 12 meses" e reposições no aniversário (RF-CAR-05) | E4b (AD-012) |
| Sugestão de repartição para a isenção de R$ 20 mil (RF-CAR-06) | E4b (AD-012) |
| Calendário de revisão, card "Próxima ação" na tela inicial, lembretes, notificações e `.ics` (RF-REV-01 a 06, RF-EXP-03) | E4b (AD-012) |
| Confirmação explícita ao gerar recomendação com dados atrasados (RF-REV-03 CA1) | E4b (AD-012). A E4a mostra a data do pregão usado (REC-06) |
| Exportação da lista de vendas | E4b; a E4a só exporta compras |
| Simulação de 24 meses e E2E do fluxo pela tela inicial (DoD da E4) | E4b, que tem as vendas e a tela inicial |
| E-mail por SMTP | Adiado (AD-012) |
| Mais de um plano (RF-CAR-08) | E5 |
| Desempenho, proventos e aderência (RF-ACO-*) | E5 |
| Alterar os parâmetros de um plano criado | Nada pede; com compras feitas, mudaria o cronograma já seguido. Sem compras, o usuário exclui e cria de novo (PLN-10) |
| Feriados de 2028 em diante pré-carregados | RF-CFG-02 pede o ano corrente e o seguinte; os demais o usuário cadastra (HOL-02) |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Ranking da recomendação | Ao gerar, o sistema calcula o ranking no último pregão ≤ min(hoje, data do lote), reaproveitando o snapshot de mesmo hash (SNP-05 da E3), e vincula a recomendação a ele | Pergunta "Which ranking does it use?" | y - user: "Calculate on demand (Recommended)" |
| Gerar antes da data | Só o próximo lote pendente, a qualquer momento; antes da data prevista a tela avisa | Pergunta "Can the user generate the recommendation for the next tranche before its scheduled date?" | y - user: "Yes, with a warning (Recommended)" |
| Excluir o plano | "Excluir plano", com confirmação, só enquanto nenhuma compra foi confirmada | Pergunta "Can the user delete the plan?" | y - user: "Only with no purchases (Recommended)" |
| Feriados | RF-CFG-02 entra na E4a, com feriados de 2026 e 2027 pré-carregados e editáveis | AD-013 | y - user: "Move RF-CFG-02 to E4a (Recommended)" |
| Preço de referência | O preço que o snapshot usou para a classe do ticker representativo, com o pregão dele | O snapshot já guarda preço e pregão por ticker (memória da E3); prende a recomendação ao snapshot (RF-CAR-03 CA3) | y - user: "approved" (spec) |
| Ticker recomendado | O ticker representativo da linha do ranking | É o ticker que a E3 mostra e desempata | y - user: "approved" (spec) |
| Um plano só | Criar um segundo plano com um já existente responde 409 | RF-CAR-08 (múltiplos planos) é E5 | y - user: "approved" (spec) |
| Data de início | `startDate` ≥ hoje; padrão hoje | O plano olha para a frente; quem já tem ações não as registra pela E4a | y - user: "approved" (spec) |
| Soma de meses | `startDate + i × k meses` com o dia limitado ao último dia do mês (31/01 + 1 mês = 28/02), depois o próximo dia útil | Regra usual de calendário; o doc 03 não trata fim de mês | y - user: "approved" (spec) |
| Ano sem feriados | Num ano sem nenhum feriado cadastrado só fins de semana são pulados, e a tela de plano avisa | Datas da E4a chegam a `startDate` + 10 meses e podem passar de 2027 | y - user: "approved" (spec) |
| Edição de feriado | Incluir ou remover um feriado recalcula as datas dos lotes ainda sem recomendação; os demais ficam | A data de um lote já recomendado ou comprado é fato registrado | y - user: "approved" (spec) |
| Quantidade | Sempre número inteiro de ações. Com `allowFractionalShares` desligado, múltiplo de 100 (03 §4.4) | Mercado fracionário da B3 negocia de 1 a 99 ações inteiras | y - user: "approved" (spec) |
| Capital não usado | A sobra de caixa de um lote não passa para o próximo; o capital de cada lote é sempre `capital_total × tamanho / N` | 03 §4.2 fixa a fórmula | y - user: "approved" (spec) |
| Gerar de novo | Enquanto nenhuma compra do lote foi confirmada nem marcada "Não comprei", "Gerar novamente" troca a recomendação | Permite usar um ranking mais novo antes de comprar | y - user: "approved" (spec) |
| Compra fora da recomendação | O ticker precisa estar no snapshot do lote; o desvio é registrado e o alerta da p. 110 aparece | RF-CAR-07; só o snapshot tem preço e posição para a compra | y - user: "approved" (spec) |
| Data da compra | Entre a data de início do plano e hoje | Compra futura não existe; compra antes do plano não pertence a ele | y - user: "approved" (spec) |
| Rotas | `/carteira` (plano, cronograma, posições, desvios), `/carteira/novo-plano`, `/carteira/lotes/:n` (recomendação e confirmação); menu "Carteira" | Rotas de `frontend-react.md` | y - user: "approved" (spec) |
| Feriados na tela | Seção "Feriados B3" em `/configuracoes` | RF-CFG-02 é configuração | y - user: "approved" (spec) |
| Arquivos exportados | `lote-<n>-<AAAA-MM-DD>.csv` e `.pdf`, com a data do pregão de referência; CSV no formato da E3 (UTF-8 com BOM, `;`, vírgula decimal, aviso legal na primeira linha) | Mesmo formato do ranking (RF-EXP-01) | y - user: "approved" (spec) |
| PDF | Gerado na API com `pdfkit` | AD-012 | y - user: "pdfkit on the API (Recommended)" |
| Lista de feriados 2026–2027 | 2026: 01/01, 16/02, 17/02, 03/04, 21/04, 01/05, 04/06, 07/09, 12/10, 02/11, 20/11, 24/12, 25/12, 31/12. 2027: 01/01, 08/02, 09/02, 26/03, 21/04, 27/05, 07/09, 12/10, 02/11, 15/11, 24/12, 31/12 (feriados em fim de semana omitidos) | Feriados nacionais + Carnaval, Corpus Christi, 24/12 e 31/12 sem pregão. O usuário confere com o calendário oficial da B3, que pode mudar por ano | y - user: "approved" (spec) |
| Branch | `feat/portfolio-plano-lotes`, a partir de `feat/screening-ranking` | A E3 ainda não está em `main` e o repositório não tem remote | y - user: "approved" (spec) |

**Open questions:** none - all resolved or logged above (required before the spec is confirmed).

---

## User Stories

### P1: Criação do plano e termo de ciência ⭐ MVP

**User Story**: Como investidor, quero criar um plano com meu capital e o número de ações para seguir os Passos 4 e 5 do livro sem fazer as contas.

**Why P1**: Sem plano não há lotes (RF-CAR-01, RF-EDU-02).

**Acceptance Criteria**:

1. PLN-01: WHEN o usuário abre `/carteira/novo-plano` THEN o sistema SHALL mostrar os campos capital total, número de ações (padrão 30), intervalo entre lotes (padrão 2 meses, opções 2 e 3), data de início (padrão hoje), regime fiscal (padrão Brasil, opções Brasil e EUA didático), aporte adicional por reposição (padrão R$ 0,00), manter se ainda no topo (padrão ligado) e permite fracionário (padrão ligado).
2. PLN-02: The system SHALL mostrar no formulário o texto "O livro recomenda manter 20 a 30 ações (p. 102), comprando 5 a 7 a cada 2–3 meses (p. 104)".
3. PLN-03: IF o número de ações está fora de 20 a 30 THEN o sistema SHALL recusar com HTTP 422 e a mensagem "Tamanho da carteira deve estar entre 20 e 30 ações (livro p. 102)".
4. PLN-04: IF o número de ações é 29 ou 30 e o intervalo é 3 meses THEN o sistema SHALL recusar com HTTP 422 e a mensagem "Com 29 ou 30 ações a cada 3 meses, o 5º lote cairia no mês 12. Use intervalo de 2 meses ou até 28 ações (livro p. 104)".
5. PLN-05: IF o capital total é ≤ 0 ou o aporte adicional é < 0 THEN o sistema SHALL recusar com HTTP 422 e uma mensagem em pt-BR no campo.
6. PLN-06: IF a data de início é anterior a hoje THEN o sistema SHALL recusar com HTTP 422 e a mensagem "A data de início não pode ser anterior a hoje".
7. PLN-07: The system SHALL mostrar o termo de ciência com os cinco pontos de RF-EDU-02, cada um com a página do livro: (1) a estratégia pode ficar abaixo do mercado por anos (p. 68, p. 78); (2) só cerca de metade das ações escolhidas bate o mercado individualmente (p. 109); (3) bater o mercado não é o mesmo que ganhar dinheiro (nota 24); (4) o compromisso mínimo é de 3 a 5 anos (p. 111); (5) os resultados do livro são dos EUA (1988–2009) e não garantem resultados na B3.
8. PLN-08: WHILE a caixa "Li e entendi os pontos acima" está desmarcada o sistema SHALL manter o botão "Criar plano" desabilitado.
9. PLN-09: IF a API recebe um pedido de criação sem o aceite THEN o sistema SHALL recusar com HTTP 422 e não criar o plano.
10. PLN-10: WHEN o plano é criado THEN o sistema SHALL guardar a data e a hora do aceite e mostrar em `/carteira` "Termo de ciência aceito em DD/MM/AAAA".
11. PLN-11: IF já existe um plano THEN o sistema SHALL recusar a criação com HTTP 409 e a mensagem "Já existe um plano de carteira. Exclua-o antes de criar outro".
12. PLN-12: WHILE o plano não tem compra confirmada, WHEN o usuário usa "Excluir plano" e confirma THEN o sistema SHALL apagar o plano com lotes, recomendações e desvios e levar a `/carteira` sem plano.
13. PLN-13: IF o plano tem ao menos uma compra confirmada THEN o sistema SHALL esconder "Excluir plano" e a API SHALL recusar a exclusão com HTTP 409.
14. PLN-14: WHEN não existe plano THEN `/carteira` SHALL mostrar "Nenhum plano criado" e o botão "Criar plano", que leva a `/carteira/novo-plano`.
15. PLN-15: The system SHALL guardar capital total e aporte adicional como `Decimal` (`TEXT` no banco, `string` no JSON).

**Independent Test**: Criar um plano com R$ 100.000, 30 ações e 2 meses, aceitar o termo e ver `/carteira` com o termo aceito e 5 lotes.

---

### P1: Cronograma de lotes em dias úteis ⭐ MVP

**User Story**: Como investidor, quero ver quando comprar cada lote, quantas ações e quanto dinheiro, para montar a carteira em 9 ou 10 meses.

**Why P1**: É o Passo 5 do livro (RF-CAR-02) e a base do calendário da E4b.

**Acceptance Criteria**:

1. SCH-01: WHEN o plano é criado THEN o sistema SHALL gerar L = ceil(N / 7) lotes.
2. SCH-02: The system SHALL distribuir N ações nos L lotes com diferença máxima de 1 entre eles, lotes maiores primeiro, cada lote com 5 a 7 ações.
3. SCH-03: The system SHALL datar o lote i (i = 0..L−1) em `startDate + i × k meses`, com o dia limitado ao último dia do mês, e mover a data para o próximo dia útil da B3.
4. SCH-04: The system SHALL calcular o capital do lote i como `capital_total × tamanho_i / N` com `Decimal`, sem arredondar o valor guardado.
5. SCH-05: WHEN o plano tem N = 30, k = 2, capital R$ 100.000 e início 04/01/2027 THEN o sistema SHALL gerar 5 lotes de 6 ações e R$ 20.000,00 em 04/01/2027, 04/03/2027, 04/05/2027, 05/07/2027 e 06/09/2027.
6. SCH-06: WHEN o plano tem N = 28 e k = 3 THEN o sistema SHALL gerar 4 lotes de 7 ações, cada um com 25% do capital, nos meses 0, 3, 6 e 9.
7. SCH-07: WHEN N = 20 e k = 2 THEN o sistema SHALL gerar os tamanhos 7, 7, 6; WHEN N = 22 THEN 6, 6, 5, 5; WHEN N = 25 THEN 7, 6, 6, 6.
8. SCH-08: WHEN o início é 30/12/2026 e k = 2 THEN o sistema SHALL datar o lote 1 em 30/12/2026 e o lote 2 em 01/03/2027 (30/02 vira 28/02/2027, domingo, e passa para segunda).
9. SCH-09: WHEN `startDate + i × k meses` cai em sábado, domingo ou feriado cadastrado THEN o sistema SHALL usar o próximo dia que não é nenhum deles.
10. SCH-10: WHEN o usuário abre `/carteira` THEN o sistema SHALL mostrar cada lote com número, data prevista (DD/MM/AAAA), número de ações, capital (R$) e situação ("Pendente", "Recomendado", "Comprado").

**Independent Test**: Criar um plano N = 28, k = 3 e ver 4 lotes de 7 ações com 25% do capital, nos meses 0, 3, 6 e 9, todos em dia útil.

---

### P1: Feriados da B3

**User Story**: Como investidor, quero que as datas caiam em dias de pregão e poder corrigir a lista de feriados.

**Why P1**: SCH-03 depende dela (RF-CFG-02, AD-013).

**Acceptance Criteria**:

1. HOL-01: The system SHALL vir com os feriados da B3 de 2026 e 2027 listados nas Assumptions.
2. HOL-02: WHEN o usuário inclui uma data com descrição na seção "Feriados B3" de `/configuracoes` THEN o sistema SHALL guardá-la e mostrá-la na lista do ano, em ordem de data.
3. HOL-03: WHEN o usuário remove um feriado THEN o sistema SHALL apagá-lo da lista.
4. HOL-04: IF a data incluída já é feriado THEN o sistema SHALL recusar com HTTP 409 e a mensagem "DD/MM/AAAA já é feriado".
5. HOL-05: IF a data incluída é sábado ou domingo THEN o sistema SHALL recusar com HTTP 422 e a mensagem "DD/MM/AAAA é fim de semana; não precisa ser cadastrado".
6. HOL-06: WHEN um feriado é incluído ou removido THEN o sistema SHALL recalcular a data dos lotes sem recomendação e manter a dos demais.
7. HOL-07: IF um lote cai num ano sem nenhum feriado cadastrado THEN `/carteira` SHALL mostrar "Feriados de AAAA não cadastrados: as datas pulam só fins de semana" com link para `/configuracoes`.

**Independent Test**: Incluir um feriado na data de um lote pendente e ver o lote passar para o dia útil seguinte.

---

### P1: Recomendação do lote ⭐ MVP

**User Story**: Como investidor, quero que o sistema escolha as ações do lote e as quantidades, para não escolher a dedo (p. 109–110).

**Why P1**: É o Passo 4 do livro (RF-CAR-03).

**Acceptance Criteria**:

1. REC-01: WHEN o usuário usa "Gerar recomendação" no próximo lote pendente THEN o sistema SHALL calcular o ranking no último pregão ≤ min(hoje, data do lote), reaproveitando o snapshot de mesmo hash, e guardar a recomendação vinculada ao id desse snapshot.
2. REC-02: The system SHALL percorrer o ranking por posição final e pular a empresa que já está entre as posições ativas, que tem `ebit_negativo`, que não tem preço, ou que tem `resultado_recente` quando `blockRecentResults` está ligado, até completar o tamanho do lote.
3. REC-03: WHERE `allowFractionalShares` está ligado the system SHALL sugerir para cada ação `quantidade = floor((capital_do_lote / tamanho) / preço)`.
4. REC-04: WHERE `allowFractionalShares` está desligado the system SHALL sugerir `quantidade = floor((capital_do_lote / tamanho) / (preço × 100)) × 100`.
5. REC-05: The system SHALL calcular `valor = quantidade × preço` por ação e `sobra = capital_do_lote − Σ valor` com `Decimal`.
6. REC-06: WHEN a recomendação é mostrada THEN o sistema SHALL exibir, por ação, ticker, posição no ranking, preço de referência, data do pregão do preço, quantidade e valor, e, no lote, o capital, o total e a sobra de caixa.
7. REC-07: WHEN o lote tem capital R$ 20.000,00, 6 ações e uma delas custa R$ 46,16 THEN o sistema SHALL sugerir 72 ações e R$ 3.323,52 para ela; com fracionário desligado e preço R$ 10,00, 300 ações.
8. REC-08: The system SHALL mostrar a data-base do snapshot usado com o link "Ver ranking", que abre `/ranking?snapshot=<id>`.
9. REC-09: IF o ranking tem menos empresas aptas que o tamanho do lote THEN o sistema SHALL recomendar todas as aptas e mostrar "Só N empresas aptas no ranking; o lote fica com N ações".
10. REC-10: IF a base não tem nenhum pregão ≤ a data de cálculo THEN o sistema SHALL recusar com HTTP 422 e a mensagem "Importe as cotações da B3 antes de gerar a recomendação".
11. REC-11: IF o lote pedido não é o próximo lote pendente THEN o sistema SHALL recusar com HTTP 409 e a mensagem "Gere primeiro o lote N".
12. REC-12: WHILE hoje é anterior à data prevista do lote, WHEN a recomendação é gerada THEN o sistema SHALL mostrar "O lote N está previsto para DD/MM/AAAA (livro p. 104)".
13. REC-13: WHILE nenhuma compra do lote foi confirmada nem marcada "Não comprei", WHEN o usuário usa "Gerar novamente" THEN o sistema SHALL substituir a recomendação por uma nova (REC-01).
14. REC-14: IF uma ação recomendada tem quantidade sugerida 0 THEN o sistema SHALL mostrar "Capital por ação menor que o preço do lote padrão" na linha dela.
15. REC-15: The system SHALL nunca recomendar empresa com `ebit_negativo` nem empresa já presente entre as posições ativas.

**Independent Test**: Com dados importados, criar o plano, abrir o lote 1 e gerar a recomendação: 6 ações das primeiras do ranking, com quantidades, valores e sobra.

---

### P1: Confirmação das compras ⭐ MVP

**User Story**: Como investidor, quero registrar o que comprei de fato para o sistema saber minhas posições e quando vendê-las.

**Why P1**: Só compras confirmadas entram na carteira (RF-CAR-04).

**Acceptance Criteria**:

1. BUY-01: WHEN o usuário confirma uma ação recomendada com data, quantidade, preço médio e custos THEN o sistema SHALL criar a posição ativa com esses valores.
2. BUY-02: WHEN uma posição ativa é criada THEN o sistema SHALL definir a data de venda prevista como data da compra + 12 meses, movida para o próximo dia útil da B3.
3. BUY-03: WHEN o usuário usa "Confirmar lote com os valores sugeridos" THEN o sistema SHALL confirmar todas as ações ainda abertas do lote com data hoje, quantidade sugerida, preço de referência e custos R$ 0,00.
4. BUY-04: WHEN o usuário edita uma compra confirmada THEN o sistema SHALL guardar os novos valores e recalcular a data de venda prevista.
5. BUY-05: IF a quantidade não é inteira e > 0, o preço não é > 0, os custos são < 0, ou a data está fora do intervalo entre o início do plano e hoje THEN o sistema SHALL recusar com HTTP 422 e uma mensagem em pt-BR no campo.
6. BUY-06: The system SHALL incluir na carteira ativa só as compras confirmadas; recomendação sem confirmação não é posição.
7. BUY-07: WHEN todas as ações do lote estão confirmadas ou marcadas "Não comprei" THEN o sistema SHALL mudar a situação do lote para "Comprado".
8. BUY-08: IF a empresa já está entre as posições ativas THEN o sistema SHALL recusar a compra com HTTP 409 e a mensagem "<TICKER> já está na carteira".
9. BUY-09: WHEN o usuário abre `/carteira` THEN o sistema SHALL listar as posições ativas com ticker, lote, data da compra, quantidade, preço médio, custos e data de venda prevista.
10. BUY-10: WHEN uma compra é confirmada THEN o sistema SHALL publicar o evento `portfolio.purchase-confirmed` com plano, posição, ticker, data da compra e data de venda prevista, depois do commit.

**Independent Test**: Confirmar o lote 1 com os valores sugeridos e ver 6 posições ativas com venda prevista 12 meses depois, em dia útil.

---

### P1: Desvios do plano

**User Story**: Como investidor, quero ver quando deixei de seguir a fórmula, porque o livro diz que escolher a dedo atrapalha (p. 109–110).

**Why P1**: RF-CAR-07 é obrigatório (M).

**Acceptance Criteria**:

1. DEV-01: WHEN o usuário marca uma ação recomendada como "Não comprei" THEN o sistema SHALL registrar um desvio do tipo pulada e mostrar o alerta "O livro desaconselha escolher a dedo entre as ações da lista: a maioria parece desfavorecida no momento da compra, e é isso que cria a oportunidade (p. 109–110)."
2. DEV-02: WHEN o usuário marca "Não comprei" THEN o sistema SHALL oferecer como substituta a próxima empresa do ranking do lote pelas regras de REC-02, fora as já recomendadas no lote, com quantidade calculada como em REC-03/REC-04.
3. DEV-03: WHEN o usuário usa "Usar substituta" THEN o sistema SHALL acrescentá-la à recomendação do lote, aberta para confirmação.
4. DEV-04: WHEN o usuário usa "Adicionar compra fora da recomendação" e confirma um ticker do snapshot do lote THEN o sistema SHALL criar a posição, registrar um desvio do tipo fora da lista e mostrar o alerta de DEV-01.
5. DEV-05: IF o ticker de uma compra fora da recomendação não está no snapshot do lote THEN o sistema SHALL recusar com HTTP 422 e a mensagem "<TICKER> não está no ranking deste lote".
6. DEV-06: WHEN o usuário abre `/carteira` THEN o sistema SHALL mostrar "Desvios do plano: N", com N = número de desvios registrados.
7. DEV-07: WHEN um desvio é registrado THEN o sistema SHALL publicar o evento `portfolio.deviation-registered` depois do commit.

**Independent Test**: Marcar uma recomendação como "Não comprei", ver o alerta e a substituta, e ver "Desvios do plano: 1" em `/carteira`.

---

### P1: Exportação da lista de compras

**User Story**: Como investidor, quero levar a lista do lote para a corretora.

**Why P1**: RF-EXP-02 é obrigatório (M).

**Acceptance Criteria**:

1. EXP-01: WHEN o usuário usa "Exportar CSV" na recomendação THEN o sistema SHALL baixar `lote-<n>-<AAAA-MM-DD>.csv` com uma linha por ação: ticker, quantidade, preço de referência e valor.
2. EXP-02: The system SHALL escrever o CSV em UTF-8 com BOM, separador `;`, decimal com vírgula, datas DD/MM/AAAA e o aviso de RNF-LEG-01 na primeira linha.
3. EXP-03: WHEN o usuário usa "Exportar PDF" THEN o sistema SHALL baixar `lote-<n>-<AAAA-MM-DD>.pdf` com número e data do lote, data do pregão de referência, a tabela ticker, quantidade, preço de referência e valor, o total, a sobra e o aviso de RNF-LEG-01.
4. EXP-04: IF o lote não tem recomendação THEN o sistema SHALL responder HTTP 404 às exportações.

**Independent Test**: Gerar a recomendação e baixar o CSV e o PDF, cada um com o aviso legal e as 6 ações.

---

### P1: Telas, aviso legal e fluxo

**User Story**: Como investidor, quero seguir o lote em poucas telas, inclusive no celular.

**Why P1**: RNF-USA-05, RNF-USA-04, RNF-LEG-01.

**Acceptance Criteria**:

1. WEB-01: The system SHALL mostrar "Carteira" no menu lateral, levando a `/carteira`.
2. WEB-02: WHEN o usuário abre um lote pendente em `/carteira` THEN o sistema SHALL abrir `/carteira/lotes/:n`, onde gerar a recomendação, exportar e confirmar acontecem na mesma tela.
3. WEB-03: The system SHALL mostrar o aviso de RNF-LEG-01 em `/carteira`, `/carteira/novo-plano` e `/carteira/lotes/:n`.
4. WEB-04: The system SHALL mostrar `/carteira` e `/carteira/lotes/:n` a 360 px sem rolagem horizontal da página; tabelas largas rolam dentro do próprio contêiner.
5. WEB-05: WHILE os dados carregam the system SHALL mostrar Skeleton; IF a API falha THEN o sistema SHALL mostrar o `detail` do Problem Details num toast.
6. WEB-06: The system SHALL formatar valores em R$ `1.234,56`, datas DD/MM/AAAA e quantidades com separador de milhar.
7. WEB-07: WHEN o usuário percorre criar plano → gerar recomendação do lote 1 → confirmar com os valores sugeridos THEN o teste E2E SHALL ver 6 posições ativas em `/carteira`.

**Independent Test**: Percorrer o fluxo no navegador a 360 px.

---

## Edge Cases

- IF o ranking do lote tem todas as primeiras empresas já na carteira THEN o sistema SHALL seguir descendo o ranking até completar o lote (REC-02).
- IF duas compras da mesma empresa chegam juntas THEN o sistema SHALL aceitar uma e recusar a outra com HTTP 409 (BUY-08, numa transação).
- IF o usuário clica duas vezes em "Gerar recomendação" THEN o botão SHALL estar desabilitado no segundo clique e o servidor SHALL guardar uma recomendação só.
- IF o preço de referência é maior que o capital por ação THEN a quantidade SHALL ser 0 com o aviso de REC-14.
- IF o feriado incluído não afeta nenhum lote THEN as datas SHALL ficar iguais (HOL-06).

## Implicit-requirement sweep

| Dimension | Resolution |
| --------- | ---------- |
| Input validation & bounds | PLN-03 a PLN-06, PLN-09, BUY-05, HOL-04, HOL-05, DEV-05; contratos Zod em `@mf/contracts` |
| Failure / partial-failure states | REC-09, REC-10, WEB-05; cada caso de uso numa transação (UnitOfWork) |
| Idempotency / retry / duplicate handling | REC-01 reaproveita o snapshot de mesmo hash; BUY-08; HOL-04; botões desabilitados durante o envio |
| Auth boundaries & rate limits | N/A because o sistema é pessoal e a autenticação é E5 (RNF-SEG-02) |
| Concurrency / ordering | BUY-08 e PLN-11 checados dentro da transação; REC-11 impõe a ordem dos lotes |
| Data lifecycle / expiry | PLN-12, PLN-13: o plano só some antes da primeira compra; feriados editáveis (HOL-02, HOL-03) |
| Observability | Log `info` de plano criado, recomendação gerada (lote, snapshot, ms) e compra confirmada, sem valores da carteira (RNF-MAN-04) |
| External-dependency failure | N/A because tudo lê a base local; o ranking é calculado pela fachada de `screening` |
| State-transition integrity | Lote: Pendente → Recomendado → Comprado (REC-01, BUY-07); REC-11, REC-13, PLN-13 guardam as transições |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| PLN-01 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-02 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-03 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-04 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-05 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-06 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-07 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-08 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-09 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-10 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-11 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-12 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-13 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-14 | P1: Criação do plano e termo de ciência | Design | Pending |
| PLN-15 | P1: Criação do plano e termo de ciência | Design | Pending |
| SCH-01 | P1: Cronograma de lotes em dias úteis | Design | Pending |
| SCH-02 | P1: Cronograma de lotes em dias úteis | Design | Pending |
| SCH-03 | P1: Cronograma de lotes em dias úteis | Design | Pending |
| SCH-04 | P1: Cronograma de lotes em dias úteis | Design | Pending |
| SCH-05 | P1: Cronograma de lotes em dias úteis | Design | Pending |
| SCH-06 | P1: Cronograma de lotes em dias úteis | Design | Pending |
| SCH-07 | P1: Cronograma de lotes em dias úteis | Design | Pending |
| SCH-08 | P1: Cronograma de lotes em dias úteis | Design | Pending |
| SCH-09 | P1: Cronograma de lotes em dias úteis | Design | Pending |
| SCH-10 | P1: Cronograma de lotes em dias úteis | Design | Pending |
| HOL-01 | P1: Feriados da B3 | Design | Pending |
| HOL-02 | P1: Feriados da B3 | Design | Pending |
| HOL-03 | P1: Feriados da B3 | Design | Pending |
| HOL-04 | P1: Feriados da B3 | Design | Pending |
| HOL-05 | P1: Feriados da B3 | Design | Pending |
| HOL-06 | P1: Feriados da B3 | Design | Pending |
| HOL-07 | P1: Feriados da B3 | Design | Pending |
| REC-01 | P1: Recomendação do lote | Design | Pending |
| REC-02 | P1: Recomendação do lote | Design | Pending |
| REC-03 | P1: Recomendação do lote | Design | Pending |
| REC-04 | P1: Recomendação do lote | Design | Pending |
| REC-05 | P1: Recomendação do lote | Design | Pending |
| REC-06 | P1: Recomendação do lote | Design | Pending |
| REC-07 | P1: Recomendação do lote | Design | Pending |
| REC-08 | P1: Recomendação do lote | Design | Pending |
| REC-09 | P1: Recomendação do lote | Design | Pending |
| REC-10 | P1: Recomendação do lote | Design | Pending |
| REC-11 | P1: Recomendação do lote | Design | Pending |
| REC-12 | P1: Recomendação do lote | Design | Pending |
| REC-13 | P1: Recomendação do lote | Design | Pending |
| REC-14 | P1: Recomendação do lote | Design | Pending |
| REC-15 | P1: Recomendação do lote | Design | Pending |
| BUY-01 | P1: Confirmação das compras | Design | Pending |
| BUY-02 | P1: Confirmação das compras | Design | Pending |
| BUY-03 | P1: Confirmação das compras | Design | Pending |
| BUY-04 | P1: Confirmação das compras | Design | Pending |
| BUY-05 | P1: Confirmação das compras | Design | Pending |
| BUY-06 | P1: Confirmação das compras | Design | Pending |
| BUY-07 | P1: Confirmação das compras | Design | Pending |
| BUY-08 | P1: Confirmação das compras | Design | Pending |
| BUY-09 | P1: Confirmação das compras | Design | Pending |
| BUY-10 | P1: Confirmação das compras | Design | Pending |
| DEV-01 | P1: Desvios do plano | Design | Pending |
| DEV-02 | P1: Desvios do plano | Design | Pending |
| DEV-03 | P1: Desvios do plano | Design | Pending |
| DEV-04 | P1: Desvios do plano | Design | Pending |
| DEV-05 | P1: Desvios do plano | Design | Pending |
| DEV-06 | P1: Desvios do plano | Design | Pending |
| DEV-07 | P1: Desvios do plano | Design | Pending |
| EXP-01 | P1: Exportação da lista de compras | Design | Pending |
| EXP-02 | P1: Exportação da lista de compras | Design | Pending |
| EXP-03 | P1: Exportação da lista de compras | Design | Pending |
| EXP-04 | P1: Exportação da lista de compras | Design | Pending |
| WEB-01 | P1: Telas, aviso legal e fluxo | Design | Pending |
| WEB-02 | P1: Telas, aviso legal e fluxo | Design | Pending |
| WEB-03 | P1: Telas, aviso legal e fluxo | Design | Pending |
| WEB-04 | P1: Telas, aviso legal e fluxo | Design | Pending |
| WEB-05 | P1: Telas, aviso legal e fluxo | Design | Pending |
| WEB-06 | P1: Telas, aviso legal e fluxo | Design | Pending |
| WEB-07 | P1: Telas, aviso legal e fluxo | Design | Pending |

**Coverage:** 75 total, 0 mapped to tasks, 75 unmapped ⚠️ (tasks.md vem depois da aprovação)

Origem: RF-CAR-01 → PLN-01..06, PLN-11..15; RF-EDU-02 → PLN-07..10; RF-CAR-02 → SCH-*; RF-CFG-02 → HOL-*; RF-CAR-03 → REC-*; RF-CAR-04 → BUY-*; RF-CAR-07 → DEV-*; RF-EXP-02 → EXP-*; RNF-LEG-01 / RF-EDU-04 → WEB-03, EXP-02, EXP-03; RNF-USA-01, 04, 05 → WEB-04, WEB-06, WEB-02, WEB-07.

## Sources

- `docs/requisitos/04-requisitos-funcionais.md` - RF-CAR-01 a 04, RF-CAR-07, RF-EDU-02, RF-CFG-02, RF-EXP-02
- `docs/requisitos/03-especificacao-dos-calculos.md` §4.1 a §4.4 - parâmetros, lotes, seleção e quantidades; §4.5 - data de venda prevista
- `docs/requisitos/05-requisitos-nao-funcionais.md` - RNF-LEG-01, RNF-USA-01, 04, 05, RNF-MAN-04
- `docs/requisitos/06-etapas-de-implementacao.md` E4 - entregáveis e DoD
- `.specs/STATE.md` - AD-012 (divisão da E4, `pdfkit`), AD-013 (feriados na E4a)
- `.claude/rules/ddd.md` - agregado `PortfolioPlan`, `TrancheScheduleFactory`, `TrancheSelectionPolicy`, `EqualWeightQuantitySizer`

---

## Success Criteria

- [ ] Os cenários CA1 e CA2 de RF-CAR-02 passam como testes de domínio.
- [ ] O fluxo criar plano → recomendação → confirmação roda no navegador em 3 telas e no E2E.
- [ ] A recomendação do lote 1 sobre a base real sai em ≤ 5 s (o mesmo limite do ranking, RNF-DES-01).
