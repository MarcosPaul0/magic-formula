# 03 — Especificação dos Cálculos

Este documento é a **especificação normativa** dos cálculos. A implementação deve reproduzir exatamente estas regras, e os testes automatizados devem cobri-las (RNF-QUA-02). Os parâmetros configuráveis aparecem como `nome_parametro` com seu valor padrão.

Notação: `C(x)` é o valor da conta CVM de código `x`, em reais (já multiplicado pela escala), na data de referência indicada.

---

## 0. Data-base e dados vigentes

- **Data-base (`data_base`)** é a data em que o ranking é calculado. Por padrão, é o último pregão com cotação importada.
- **Demonstração vigente** de uma empresa é o documento (ITR ou DFP) com o **maior `DT_REFER`** cujo `DT_RECEB ≤ data_base`. Entre versões, vale a **maior `VERSAO`** com `DT_RECEB ≤ data_base`. Essa regra garante o caráter *point-in-time* exigido no backtest (nota 10, p. 139).
- **[Adaptação B3]** A CVM só publica linhas da maior versão, então uma versão anterior pode estar vigente na data-base e não ter linhas. Nesse caso, usa-se a demonstração anterior com linhas e `DT_RECEB ≤ data_base`, com a marcação `versao_vigente_sem_linhas`. `idade_max_balanco_dias` (U5) continua limitando a idade (AD-006).
- **[Adaptação B3]** Só demonstrações e cotações são *point-in-time*. O cadastro da CVM, o FCA e a classificação setorial não têm `DT_RECEB` e valem como estão hoje em qualquer data-base, o que afeta U1, U2, U4 e U9: consultar uma data passada pode divergir do universo real da época. Essa limitação deve ser resolvida na E6, antes do backtest (AD-011).
- **Preço vigente** é o `PREULT / FATCOT` do último pregão `≤ data_base`. Se o último negócio tiver mais de `max_dias_sem_negocio = 5` pregões de atraso, o ticker fica **sem preço**.
- O lucro usa os **últimos 12 meses**, o balanço é o **mais recente** e o preço é o **fechamento mais recente** (nota 48, p. 148).

---

## 1. Universo de empresas

A elegibilidade é avaliada **por empresa** (CNPJ), não por ticker. Cada empresa aparece **uma única vez** no ranking.

### 1.1 Filtros básicos

| # | Regra | Motivo da exclusão registrado | Ref. |
|---|---|---|---|
| U1 | `SIT = ATIVO` e **[Adaptação B3]** `TP_MERC = BOLSA` no cadastro CVM ou ação ativa com `Mercado = Bolsa` no FCA (AD-009) | `nao_listada` | p. 51 |
| U2 | Possui ao menos um ticker de ação (ON, PN* ou UNIT) em `fca_valor_mobiliario` com `Mercado = Bolsa` e sem `Data_Fim_Negociacao` | `sem_ticker_acao` | p. 51 |
| U3 | Não é BDR (`Valor_Mobiliario` contendo "BDR", ou `ESPECI` iniciando com `DR`) | `estrangeira_bdr` | p. 105; nota 47 |
| U4 | Não pertence a setor excluído (§1.2) | `setor_financeiro` / `setor_utilidade_publica` | p. 105; nota 48 |
| U5 | Tem demonstração vigente com `DT_REFER ≥ data_base − idade_max_balanco_dias` (padrão **200 dias**) | `dados_desatualizados` | nota 48 |
| U6 | Tem dados suficientes para o EBIT LTM (§2.1) e para todas as contas de §2.2–2.4 | `dados_incompletos` | nota 48 |
| U7 | Liquidez (§1.3) ≥ `liquidez_minima` | `baixa_liquidez` | nota 48 |
| U8 | Valor de mercado (§2.3) ≥ `valor_mercado_minimo` | `valor_mercado_abaixo_minimo` | p. 56, p. 104 |
| U9 | **[Adaptação B3]** `SIT_EMISSOR` não contém `RECUPERAÇÃO`, `FALIDA`, `FALÊNCIA` nem `LIQUIDAÇÃO` (`excluir_recuperacao_judicial = true`). `PARALISADA` e `FASE PRÉ-OPERACIONAL` ficam | `recuperacao_judicial` | — (nota 48: dados não confiáveis) |
| U10 | Capital tangível > 0 e EV > 0 (§2.2, §2.4) | `capital_tangivel_nao_positivo` / `ev_nao_positivo` | — (indicador indefinido) |

**[Adaptação B3] Notas a U1 e U2:**

- Sem `TP_MERC = BOLSA` e sem ação ativa em Bolsa no FCA, a empresa não é do universo e fica fora das duas listas, sem motivo de exclusão (AD-009).
- O FCA traz códigos inválidos, fim de negociação errado, mercado vazio e classes faltando. Os tickers de U2 são corrigidos na leitura, sem alterar as tabelas (AD-007):
  - uma tabela versionada liga CNPJ a código do emissor: CSN `CSNA`, CSN Mineração `CMIN`, BTG `BPAC`, Marfrig `MBRF`, C&A `CEAB`, Brisanet `BRST`, OranjeBTC `OBTC`, Multilaser `MLAS`;
  - toda empresa com ticker ativo recebe os tickers cotados de mesmo prefixo de 4 letras, final `3`, `4`, `5`, `6`, `7`, `8` ou `11` e `ESPECI` iniciando com `ON`, `PN` ou `UNT`, que também definem a classe.

Toda empresa excluída deve ser registrada com **o primeiro motivo** que a excluiu (avaliados na ordem U1→U10), para exibição na tela "Empresas excluídas" (RF-UNI-04).

### 1.2 Exclusões setoriais

**Fonte preferencial:** classificação setorial da B3 (F6). Excluir quem tem **Setor Econômico = "Financeiro"** ou **"Utilidade Pública"**.

**Fonte alternativa:** `SETOR_ATIV` do cadastro CVM (F1). Excluir os valores abaixo, inclusive as variantes "Emp. Adm. Part. - <setor>":

| Grupo | Valores de `SETOR_ATIV` |
|---|---|
| Financeiro | `Bancos`; `Seguradoras e Corretoras`; `Intermediação Financeira`; `Securitização de Recebíveis`; `Arrendamento Mercantil`; `Crédito Imobiliário`; `Bolsas de Valores/Mercadorias e Futuros`; `Factoring` |
| Utilidade pública | `Energia Elétrica`; `Saneamento, Serv. Água e Gás` |

- A lista deve ser **configurável** (`setores_excluidos`), e o usuário pode reincluir setores, com um aviso de que isso diverge do livro.
- Empresas com `SETOR_ATIV = "Emp. Adm. Part. - Sem Setor Principal"` permanecem no universo, mas recebem a marcação `setor_indefinido` para revisão.

### 1.3 Liquidez

- `volume_medio(ticker) = média de VOLTOT` nos últimos `janela_liquidez = 42` pregões (cerca de 2 meses), contando **zero** nos pregões sem negócio.
- `liquidez(empresa) = max(volume_medio)` entre os tickers da empresa.
- `liquidez_minima` padrão: **R$ 1.000.000/dia**. **[Adaptação B3]** O livro não fixa um valor, apenas exclui "ações de liquidez apenas limitada" (nota 48).
- **Ticker representativo** da empresa: o de maior `volume_medio`. É o ticker exibido e recomendado.

### 1.4 Tamanho mínimo (valor de mercado)

O livro usa faixas em dólar (p. 56, p. 103–104). O sistema oferece **presets em reais**:

| Preset | `valor_mercado_minimo` | Equivalente no livro |
|---|---|---|
| Amplo | R$ 300 milhões | "acima de 50 milhões" (todas as 3.500) |
| **Padrão** | **R$ 1 bilhão** | "acima de 200 milhões" (2.500 maiores) |
| Grandes | R$ 5 bilhões | "acima de 1 bilhão" (mil maiores) |
| Personalizado | qualquer valor ≥ 0 | — |

**[Adaptação B3]** A escolha do padrão em R$ 1 bi compensa a liquidez menor da B3 em relação ao mercado americano.

**[Adaptação B3]** Faixas aceitas para os parâmetros de triagem, que o livro não define:

| Parâmetro | Faixa |
|---|---|
| `liquidez_minima` | ≥ 0 |
| `janela_liquidez` | 1 a 252 pregões |
| `valor_mercado_minimo` | ≥ 0 |
| `idade_max_balanco_dias` | 1 a 730 dias |
| `dias_resultado_recente` | 0 a 60 dias |
| `max_dias_sem_negocio` | 0 a 42 pregões |

### 1.5 Resultado divulgado recentemente

- Se `data_base − DT_RECEB` do documento vigente for ≤ `dias_resultado_recente = 7`, a empresa recebe a marcação `resultado_recente` (p. 105).
- Quando `bloquear_resultado_recente = true` (padrão), a empresa **continua no ranking**, mas **não pode ser escolhida para compra** naquela data. Na prática, o lote pula para a próxima do ranking.

---

## 2. Indicadores

### 2.1 EBIT LTM

Conta: **`3.05` — Resultado Antes do Resultado Financeiro e dos Tributos** (DRE). Corresponde ao "lucro operacional antes de juros e impostos" (p. 123).

Seja o documento vigente com período de referência terminando no trimestre `q` do ano `Y`:

| Documento vigente | Fórmula |
|---|---|
| DFP de `Y` (exercício completo) | `EBIT_LTM = C(3.05)[DFP Y, acumulado anual]` |
| ITR do trimestre `q` de `Y` (q = 1, 2, 3) | `EBIT_LTM = YTD(Y,q) + Anual(Y−1) − YTD(Y−1,q)` |

Onde:
- `YTD(Y,q)` é a linha da DRE do ITR com `ORDEM_EXERC = ÚLTIMO` e `DT_INI_EXERC` = início do exercício (acumulado no ano).
- `YTD(Y−1,q)` é a linha `ORDEM_EXERC = PENÚLTIMO` **do mesmo ITR**, que traz o comparativo já reapresentado. Se faltar, usar o ITR de `Y−1`.
- `Anual(Y−1)` é a DFP de `Y−1`.
- Para exercícios sociais que não terminam em dezembro, a regra é a mesma, considerando `DT_INI_EXERC` e `DT_FIM_EXERC` do próprio documento.
- Se algum termo estiver ausente, a empresa é excluída com o motivo `dados_incompletos`.

**Teste de referência (WEG S.A., ITR 2T2026, consolidado):** `C(3.05)` acumulado de 01/01/2026 a 30/06/2026 = R$ 3.805.395 mil. Esse valor entra como `YTD(2026,2)`.

### 2.2 Retorno sobre o Capital (ROC)

Contas do balanço da demonstração vigente (`ORDEM_EXERC = ÚLTIMO`):

| Símbolo | Conta CVM | Descrição |
|---|---|---|
| `AC` | `1.01` | Ativo Circulante |
| `CX` | `1.01.01` | Caixa e Equivalentes de Caixa |
| `AF` | `1.01.02` | Aplicações Financeiras |
| `PC` | `2.01` | Passivo Circulante |
| `EF_CP` | `2.01.04` | Empréstimos e Financiamentos (inclui debêntures) – circulante |
| `IMOB` | `1.02.03` | Imobilizado (líquido de depreciação) |

```
Capital de giro líquido (CGL) = (AC − CX − AF) − (PC − EF_CP)
CGL_ajustado                  = max(CGL, 0)        se cgl_negativo_zero = true (padrão)
                                CGL                se cgl_negativo_zero = false
Capital tangível (CT)         = CGL_ajustado + IMOB
ROC                           = EBIT_LTM / CT      (indefinido se CT ≤ 0 → U10)
```

Base no livro (p. 123–124):
- O caixa é retirado do capital de giro ("excesso de caixa desnecessário... foi excluído"). Por simplicidade, **todo** o caixa e as aplicações de curto prazo são tratados como excedentes.
- A dívida de curto prazo com juros sai do passivo circulante ("débitos sujeitos a juros, de curto prazo, foram excluídos").
- **Intangível (`1.02.04`) e ágio ficam fora** (Nota, p. 124).
- **[Adaptação B3]** `cgl_negativo_zero`: o livro não trata capital de giro negativo. Zerar evita que empresas financiadas por fornecedores tenham ROC artificialmente infinito. O usuário pode desligar a opção.
- O imobilizado inclui o direito de uso de arrendamentos (IFRS 16) quando a empresa o reporta em `1.02.03`. Esse valor não é ajustado.

### 2.3 Valor de mercado (VM)

Da `composicao_capital` da demonstração vigente:

```
Ações_ON = QT_ACAO_ORDIN_CAP_INTEGR − QT_ACAO_ORDIN_TESOURO
Ações_PN = QT_ACAO_PREF_CAP_INTEGR  − QT_ACAO_PREF_TESOURO
VM       = Ações_ON × Preço_ON + Ações_PN × Preço_PN
```

- `Preço_ON` é o preço vigente do ticker ON (final `3`). `Preço_PN` é o preço vigente do ticker PN **mais líquido** (finais `4`, `5`, `6`…). As ações preferenciais entram no valor de mercado (nota 50, p. 148).
- Se uma classe com ações em circulação não tiver preço, usar o preço da outra classe e marcar `preco_estimado`.
- Units (final `11`) **não** entram na soma, porque são compostas por ON e PN já contadas.
- Se nenhuma classe tiver preço, a empresa sai com o motivo `dados_incompletos`.
- **[Adaptação B3]** A `composicao_capital` não tem coluna de escala, e parte das empresas informa ações em milhares. Com patrimônio líquido (`C(2.03)`) positivo, se `VM / PL < 0,03`, as quantidades são multiplicadas por 1.000. Com PL ≤ 0, isso ocorre se a quantidade média diária negociada na janela de liquidez for maior que o total de ações. A empresa recebe a marcação `quantidade_acoes_inferida` (AD-005).
- **[Adaptação B3]** Se o total de ações informado, antes da inferência acima, for ≥ 3 vezes ou ≤ 1/3 do total da demonstração imediatamente anterior que tenha composição e `DT_RECEB ≤ data_base`, a empresa recebe a marcação `quantidade_acoes_suspeita` e continua no universo com o valor informado. Total anterior zero não marca (AD-010).

### 2.4 Valor da empresa (EV) e Rendimento de Resultado (EY)

| Símbolo | Conta CVM | Descrição |
|---|---|---|
| `EF_LP` | `2.02.01` | Empréstimos e Financiamentos – não circulante |

```
Dívida líquida (DL) = EF_CP + EF_LP − CX − AF
                      (+ passivos de arrendamento, se incluir_arrendamento_na_divida = true)
                      (+ C(2.03.09) participação de não controladores, se incluir_minoritarios_no_ev = true)
EV  = VM + DL                       (indefinido se EV ≤ 0 → U10)
EY  = EBIT_LTM / EV
```

- Fórmula do livro: "valor de mercado da equity + débito líquido remunerado a juros" (p. 124).
- `incluir_arrendamento_na_divida = false` e `incluir_minoritarios_no_ev = false` por padrão, para ficar próximo do livro. Ligar a primeira exige identificar, por `DS_CONTA` ("Arrendamento" ou "Arrendamentos"), as subcontas de `2.01.05` e `2.02.02`.
- A DL pode ser negativa (caixa líquido). Isso é válido e aumenta o EY.

### 2.5 Indicadores do modo alternativo (Opção 2 do livro, p. 105)

```
LL_LTM = LTM de C(3.11.01) (lucro atribuído a controladores); se ausente, C(3.11)   — mesma regra do §2.1
ROA    = LL_LTM / C(1)            (Ativo Total)
ROE    = LL_LTM / C(2.03)         (Patrimônio Líquido) — alternativa (nota 45)
P/L    = VM / LL_LTM              (indefinido se LL_LTM ≤ 0)
```

Regras do modo: `ROA ≥ roa_minimo = 25%`, excluir `P/L ≤ pl_minimo = 5`, ordenar por **P/L crescente**.

---

## 3. Ranking (Fórmula Mágica)

Entrada: as empresas do universo depois de U1–U10, com `n` empresas.

```
1. pos_ROC(e) = posição de e ordenando ROC decrescente      (1 = maior ROC)
2. pos_EY(e)  = posição de e ordenando EY decrescente       (1 = maior EY)
   Empates no mesmo indicador recebem a mesma posição (método "min": 1, 2, 2, 4).
3. pontuacao(e) = pos_ROC(e) + pos_EY(e)
4. Ordenar por pontuacao crescente. Desempates, na ordem:
   (a) maior EY   (b) maior ROC   (c) ticker representativo em ordem alfabética
5. posicao_final = 1..n  ;  decil = ceil(10 × posicao_final / n)
```

- Ref.: p. 51 (exemplo 232 + 153 = 385), nota 13, p. 52.
- **Empresas com EBIT_LTM ≤ 0** permanecem no ranking (ficam naturalmente no fim, p. 51), mas recebem a marcação `ebit_negativo` e **nunca** são recomendadas para compra.
- Os desempates (a)–(c) são **[Adaptação]**: o livro não define desempate, e eles existem para garantir resultado determinístico.

**Casos de teste obrigatórios na suíte:**

*Caso 1 — sem empates*

| Empresa | ROC | EY | pos_ROC | pos_EY | Pontuação | Posição final |
|---|---|---|---|---|---|---|
| A | 50% | 6% | 1 | 4 | 5 | 2 |
| B | 30% | 12% | 3 | 1 | 4 | **1** |
| C | 20% | 10% | 4 | 2 | 6 | 3 |
| D | 10% | 8% | 5 | 3 | 8 | 5 |
| E | 40% | 4% | 2 | 5 | 7 | 4 |

Observe que A, a melhor em ROC, perde para B, que combina melhor os dois fatores (p. 52).

*Caso 2 — empate na pontuação*

| Empresa | ROC | EY | pos_ROC | pos_EY | Pontuação | Posição final |
|---|---|---|---|---|---|---|
| X | 20% | 10% | 1 | 2 | 3 | 2 |
| Y | 10% | 20% | 2 | 1 | 3 | **1** (desempate (a): maior EY) |

---

## 4. Algoritmo de recomendação da carteira

### 4.1 Parâmetros do plano

| Parâmetro | Padrão | Faixa | Ref. |
|---|---|---|---|
| `capital_total` | — (obrigatório) | > 0 | p. 104 (Passo 4) |
| `n_acoes_alvo` (N) | **30** | 20–30 | p. 102 |
| `intervalo_lotes_meses` (k) | **2** | 2 ou 3 | p. 104 (Passo 5) |
| `data_inicio` | hoje | — | — |
| `aporte_adicional_por_reposicao` | 0 | ≥ 0 | p. 104 (Passo 6: "mais algum dinheiro adicional") |
| `manter_se_ainda_no_topo` | true | bool | [Adaptação] §4.5 |
| `permite_fracionario` | true | bool | [Adaptação B3] |

### 4.2 Número e tamanho dos lotes

```
L (nº de lotes)   = ceil(N / 7)
Restrição         = (L − 1) × k ≤ 10 meses   (carteira completa em 9–10 meses, p. 104)
Tamanhos          = distribuir N em L lotes o mais igual possível (diferença máx. 1),
                    lotes maiores primeiro; cada lote deve ter entre 5 e 7 ações (p. 103–104)
Datas dos lotes   = data_inicio + i × k meses, i = 0..L−1 (ajustar para o próximo dia útil)
Capital do lote i = capital_total × tamanho_i / N            (≈ 20%–33% por lote, p. 104)
```

Combinações válidas (o sistema deve rejeitar as outras com mensagem explicativa):

| N | k = 2 meses | k = 3 meses |
|---|---|---|
| 20–21 | 3 lotes (ex.: 7,7,6), meses 0-2-4 | 3 lotes, meses 0-3-6 |
| 22–28 | 4 lotes (ex.: 6,6,5,5), meses 0-2-4-6 | 4 lotes, meses 0-3-6-9 (N = 28: **7 a cada 3 meses**, exemplo do livro) |
| 29–30 | 5 lotes (6,6,6,6,6), meses 0-2-4-6-8 (ex.: **5–6 a cada 2 meses**, livro) | **inválido** (o 5º lote cairia no mês 12) |

### 4.3 Seleção das ações de um lote

Na data do lote, usando o **ranking mais recente** (calculado com `data_base ≤ data do lote`):

```
para cada empresa e em ordem de posicao_final:
    pular se e já está na carteira ativa
    pular se e tem marcação ebit_negativo, sem preço, ou resultado_recente (se bloqueio ativo)
    adicionar e ao lote
    parar quando o lote tiver tamanho_i empresas
```

- **Não há filtro discricionário.** O livro desaconselha escolher a dedo (p. 109–110). O usuário pode **pular manualmente** uma recomendação, mas o sistema registra o desvio e mostra o aviso da p. 110 (RF-CAR-07).

### 4.4 Quantidades sugeridas

```
valor_por_acao = capital_do_lote / tamanho_i                 (peso igual dentro do lote)
quantidade     = floor(valor_por_acao / preço)               se permite_fracionario
               = floor(valor_por_acao / (preço × 100)) × 100  caso contrário
sobra_caixa    = capital_do_lote − Σ quantidade × preço
```

### 4.5 Vendas, reposições e datas de revisão

- **Data de venda prevista** de cada posição = `data_compra_efetiva + 12 meses`, ajustada para o próximo dia útil (p. 104, Passo 6; p. 58).
- **Regime fiscal Brasil (padrão).** Não há benefício em antecipar ou postergar a venda, porque a alíquota de 15% não depende do prazo (nota 43, p. 147). Portanto, **sem ajuste de dias**.
- **Regime fiscal EUA (opcional, didático).** Aplica a regra do livro: perdedoras vendidas `dias_antes = 3` dias antes e vencedoras `dias_depois = 2` dias depois (p. 102, p. 104).
- **[Adaptação B3] Isenção de R$ 20 mil.** Se as vendas previstas de um mesmo mês civil somarem mais de R$ 20.000 e for possível repartir as vendas entre o mês atual e o seguinte, mantendo cada parte ≤ R$ 20.000 e com deslocamento ≤ `janela_isencao_dias = 10`, o sistema **sugere** a repartição e informa a economia estimada (15% do ganho). A sugestão nunca é aplicada automaticamente.
- **Reposição (Passo 6).** No aniversário do lote, as posições vendidas são substituídas pelas mais bem classificadas que não estão na carteira, até voltar ao tamanho do lote. O capital vem da venda mais o `aporte_adicional_por_reposicao`.
- **[Adaptação] `manter_se_ainda_no_topo`.** Se uma posição que completou 1 ano seria **recomprada no mesmo lote** pelo algoritmo do §4.3, o sistema recomenda **"Manter por mais 12 meses"** em vez de vender e recomprar. O efeito econômico é o mesmo e evita custos e impostos.

### 4.6 Calendário de revisão

O sistema gera e mantém os seguintes eventos:

| Tipo de evento | Quando | Ação sugerida | Ref. |
|---|---|---|---|
| `COMPRA_LOTE` | Datas do §4.2 (primeiro ano) | Comprar as ações do lote i | p. 104 (Passos 4–5) |
| `VENDA_REPOSICAO` | Aniversário de cada lote (+12 meses) | Vender o lote ou manter (§4.5), e comprar as reposições | p. 104 (Passo 6) |
| `ATUALIZAR_DADOS` | Após os prazos CVM: 2ª quinzena de mai/ago/nov e 1ª de abr | Importar ITR/DFP novos e recalcular o ranking | [02](02-fontes-de-dados.md) |
| `REVISAO_COMPROMISSO` | A cada 12 meses desde `data_inicio` | Reler os princípios e confirmar o horizonte de 3–5 anos | p. 104 (Passo 7), p. 68 |
| `FIM_HORIZONTE_MINIMO` | `data_inicio` + 3 anos e + 5 anos | Avaliar o resultado de forma justa, com janela mínima de comparação | p. 79–80 |
| `DARF` (regime Brasil) | Último dia útil do mês seguinte a um mês com vendas > R$ 20 mil e lucro | Lembrete de apuração do IR | nota 43 |

**Próxima revisão recomendada** = o evento futuro mais próximo do tipo `COMPRA_LOTE` ou `VENDA_REPOSICAO`. Entre eventos, o sistema **não** incentiva a consulta frequente do desempenho (p. 120). Veja RF-REV-05.

---

## 5. Desempenho

- **Retorno por posição** = `(valor_venda_ou_atual + proventos_recebidos − valor_compra − custos) / valor_compra`. Os proventos são lançados pelo usuário na v1.
- **Retorno da carteira:** TWR (*time-weighted return*) mensal e acumulado, e TIR (XIRR) considerando os aportes.
- **Benchmarks com o mesmo fluxo de caixa:** simular que cada aporte e retirada do usuário foi feito no **Ibovespa** e no **CDI** nas mesmas datas.
- **Janelas exibidas:** desde o início, 12 meses e 36 meses (ou "dados insuficientes" se o histórico for menor). A janela de 3 anos é destacada como "comparação significativa" (p. 80).

## 6. Backtest (Etapa 6)

- **Frequência:** a cada mês `m`, calcular o ranking com dados *point-in-time* (`DT_RECEB ≤ m`, preço de `m`) (nota 10, p. 139).
- **Carteira do mês:** as N primeiras elegíveis, com peso igual, mantidas **12 meses** (p. 58, nota 59).
- **Modo "livro":** 12 subcarteiras sobrepostas (uma iniciada por mês), igual ao estudo. Resultado anual em **janelas móveis mensais** (nota 17, nota 19).
- **Modo "plano do usuário":** simula exatamente o algoritmo do §4 (lotes, aniversários, reposições).
- **Estudo por decis:** todo o universo dividido em 10 grupos pelo ranking, cada grupo com peso igual e mantido 12 meses. Exibir o retorno anualizado por grupo, no formato das Tabelas 7.2 e A.2 (p. 59, p. 116–117).
- **Viés de sobrevivência:** incluir empresas canceladas. O cadastro CVM mantém o histórico com `SIT = CANCELADA`, e as DFP/ITR antigas continuam disponíveis. Uma ação deslistada é avaliada pelo último preço negociado.
- **Eventos corporativos:** detectar desdobramentos e grupamentos pela variação da quantidade de ações (`composicao_capital`) combinada com saltos de preço maiores que `limiar_salto = 40%` em um pregão, e ajustar a série. Na v1 o backtest considera **somente preço** (sem dividendos) e exibe essa limitação de forma clara.
- **Custos:** `custo_transacao_bps = 10` por operação, configurável.
- **Métricas:** CAGR, volatilidade anual, máximo *drawdown*, % de janelas de 12 e 36 meses acima do benchmark, pior janela de 36 meses (comparáveis às p. 78 e nota 21).

## 7. Versões do algoritmo

Cada snapshot de ranking guarda a versão do algoritmo que o calculou (`algorithmVersion`, semver). Toda mudança de fórmula, de desempate ou de marcação que altere o resultado exige uma nova versão e uma entrada nesta tabela (RNF-PRE-05).

| Versão | Data | Mudança |
|---|---|---|
| 1.0.0 | 2026-11-04 | Primeira versão. Ranking pelo §3: `pos_ROC` e `pos_EY` com empate pelo método "min", pontuação `pos_ROC + pos_EY`, desempates por maior EY, maior ROC e ticker, posição final contígua e decil. Top 30 com as 30 primeiras posições sem `ebit_negativo`. Empresas com EBIT LTM ≤ 0 ficam no ranking com a marcação `ebit_negativo` e nunca entram no Top 30. |
