# 02 — Fontes de Dados

Todas as fontes abaixo são **públicas e gratuitas**, sem cadastro nem chave de API. Os links foram verificados em **28/10/2026**.

Cada fonte tem dois modos de obtenção:
- **Automático**: o sistema baixa o arquivo pelo link.
- **Upload manual**: o usuário baixa o arquivo no navegador e envia pela tela de importação (RF-ING-07). É o modo de contingência quando o site estiver fora do ar, bloquear acesso automatizado ou o usuário estiver offline.

> O livro também cita o site **magicformulainvesting.com** (p. 103), que cobre apenas ações dos EUA, e os sites brasileiros **Fundamentus** e **Guiainvest** (nota 44, p. 147). Esses sites **não** são fonte primária deste sistema, porque não oferecem API oficial nem garantem estabilidade ou termos de uso para coleta automatizada. Veja a seção [Fontes secundárias](#6-fontes-secundárias-opcionais).

---

## Resumo

| # | Dado | Fonte | Formato | Atualização | Obrigatório |
|---|---|---|---|---|---|
| F1 | Cadastro das companhias (CNPJ, código CVM, setor, situação) | CVM – Dados Abertos | CSV `;` Latin-1 | Diária | Sim |
| F2 | Tickers e classes de ações (ON, PN, Units, BDR, segmento) | CVM – FCA | ZIP com CSV | Quando há reentrega | Sim |
| F3 | Demonstrações trimestrais (DRE, BPA, BPP, composição do capital) | CVM – ITR | ZIP com CSV | Semanal (o arquivo do ano é regravado) | Sim |
| F4 | Demonstrações anuais | CVM – DFP | ZIP com CSV | Semanal | Sim |
| F5 | Cotações diárias (fechamento, volume, nº de negócios) | B3 – COTAHIST | ZIP com TXT de posições fixas | Diária (D+1) | Sim |
| F6 | Classificação setorial B3 | B3 | XLSX/ZIP | Eventual | Recomendado |
| F7 | CDI diário e Selic | Banco Central – SGS | JSON/CSV via API | Diária | Sim (benchmark) |
| F8 | Ibovespa histórico | B3 – Índices | CSV | Diária | Sim (benchmark) |
| F9 | Lista de empresas listadas | B3 | Página web | — | Consulta (nota 11, p. 139) |

---

## 1. CVM — Portal de Dados Abertos

Portal: **https://dados.cvm.gov.br/** (grupo "Companhias Abertas")

Padrão comum a todos os arquivos da CVM:
- Separador `;`, codificação **ISO-8859-1 (Latin-1)**, decimal com ponto.
- O campo `VERSAO` indica a reapresentação. **Usar sempre a maior versão** de cada `(CNPJ_CIA, DT_REFER)`.
- Valores em `ESCALA_MOEDA` = `MIL` ou `UNIDADE`. **Normalizar para reais (unidade)**.
- `ORDEM_EXERC` = `ÚLTIMO` (período corrente) ou `PENÚLTIMO` (comparativo). Na DRE, guardar os dois: `YTD(Y−1,q)` usa o `PENÚLTIMO` ([03 §2.1](03-especificacao-dos-calculos.md)). No balanço, só `ÚLTIMO`.

### F1 — Cadastro de companhias
- **Download:** https://dados.cvm.gov.br/dados/CIA_ABERTA/CAD/DADOS/cad_cia_aberta.csv
- **Página do conjunto:** https://dados.cvm.gov.br/dataset/cia_aberta-cad
- **Campos usados:** `CNPJ_CIA`, `DENOM_SOCIAL`, `DENOM_COMERC`, `CD_CVM`, `SIT` (usar `ATIVO`), `SETOR_ATIV`, `TP_MERC`, `SIT_EMISSOR` (detecta recuperação judicial, por exemplo).
- **Uso de `TP_MERC` [Adaptação B3]:** guardam-se as linhas `BOLSA`, de qualquer situação, e as linhas `ATIVO` de outros mercados, uma por CNPJ, com a de `BOLSA` preferida. O cadastro traz `TP_MERC` vazio ou de balcão para empresas com ação em bolsa, como GGPS3 e TTEN3; por isso, o FCA também prova a listagem ([03 §1.1](03-especificacao-dos-calculos.md#11-filtros-básicos), AD-009).

### F2 — Formulário Cadastral (FCA): tickers
- **Diretório:** https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/FCA/DADOS/
- **Arquivo:** `fca_cia_aberta_<ANO>.zip` → `fca_cia_aberta_valor_mobiliario_<ANO>.csv`
- **Exemplo:** https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_2026.zip
- **Campos usados:** `CNPJ_Companhia`, `Valor_Mobiliario` (Ações Ordinárias / Preferenciais / Units / BDR…), `Codigo_Negociacao` (ticker, por exemplo `WEGE3`), `Mercado`, `Segmento` (Novo Mercado, N1, N2…), `Data_Fim_Negociacao` (vazio significa ativo).
- **Uso:** liga CNPJ a ticker, identifica as classes (ON/PN/UNIT) e exclui BDRs.
- **[Adaptação B3]** Códigos inválidos, datas de fim erradas e classes faltando são corrigidos na leitura ([03 §1.1](03-especificacao-dos-calculos.md#11-filtros-básicos), AD-007).

### F3 — Informações Trimestrais (ITR)
- **Diretório:** https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/ITR/DADOS/
- **Arquivo:** `itr_cia_aberta_<ANO>.zip` (por exemplo, https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/ITR/DADOS/itr_cia_aberta_2026.zip, cerca de 19 MB compactado)
- **Arquivos internos usados:**

| Arquivo | Conteúdo | Colunas-chave |
|---|---|---|
| `itr_cia_aberta_<ANO>.csv` | Índice dos documentos, com **data de entrega** | `CNPJ_CIA`, `DT_REFER`, `VERSAO`, `CD_CVM`, `DT_RECEB`, `LINK_DOC` |
| `itr_cia_aberta_DRE_con_<ANO>.csv` / `_ind_` | Demonstração do Resultado | `DT_INI_EXERC`, `DT_FIM_EXERC`, `CD_CONTA`, `DS_CONTA`, `VL_CONTA`, `ESCALA_MOEDA`, `ORDEM_EXERC` |
| `itr_cia_aberta_BPA_con_<ANO>.csv` / `_ind_` | Balanço – Ativo | `DT_FIM_EXERC`, `CD_CONTA`, `VL_CONTA` |
| `itr_cia_aberta_BPP_con_<ANO>.csv` / `_ind_` | Balanço – Passivo | `DT_FIM_EXERC`, `CD_CONTA`, `VL_CONTA` |
| `itr_cia_aberta_composicao_capital_<ANO>.csv` | Quantidade de ações, sem coluna de escala ([03 §2.3](03-especificacao-dos-calculos.md#23-valor-de-mercado-vm)) | `QT_ACAO_ORDIN_CAP_INTEGR`, `QT_ACAO_PREF_CAP_INTEGR`, `QT_ACAO_ORDIN_TESOURO`, `QT_ACAO_PREF_TESOURO` |

- `_con_` = consolidado e `_ind_` = individual. **Preferir consolidado** e usar o individual só quando a empresa não publica consolidado.
- Na DRE do ITR existem duas linhas por conta: a do **trimestre isolado** (`DT_INI_EXERC` = início do trimestre) e a do **acumulado no ano** (`DT_INI_EXERC` = 1º de janeiro). Veja o cálculo do LTM em [03](03-especificacao-dos-calculos.md#21-ebit-ltm).

### F4 — Demonstrações Financeiras Padronizadas (DFP)
- **Diretório:** https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/
- **Arquivo:** `dfp_cia_aberta_<ANO>.zip` (por exemplo, https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2025.zip)
- Mesma estrutura do ITR, com `dfp_` no lugar de `itr_`. Contém o exercício anual completo, necessário para calcular o EBIT LTM e o 4º trimestre.

### Prazos legais de entrega (Resolução CVM 80/2022)

| Documento | Prazo | Consequência para o sistema |
|---|---|---|
| ITR 1º trimestre (31/03) | até 45 dias, ~15/mai | Janela de atualização do ranking: **2ª quinzena de maio** |
| ITR 2º trimestre (30/06) | até 45 dias, ~14/ago | **2ª quinzena de agosto** |
| ITR 3º trimestre (30/09) | até 45 dias, ~14/nov | **2ª quinzena de novembro** |
| DFP anual (31/12) | até 3 meses, ~31/mar | **1ª quinzena de abril** |

Esses prazos definem o calendário de **atualização dos dados** (RF-REV-03). Ele é separado do calendário de **compras e vendas**, que segue o livro (2–3 meses por lote, 12 meses por posição).

---

## 2. B3 — Série Histórica de Cotações (COTAHIST)

- **Página oficial (download manual e layout):** https://www.b3.com.br/pt_br/market-data-e-indices/servicos-de-dados/market-data/historico/mercado-a-vista/series-historicas/
- **Download direto (automático):**

| Período | URL | Observação |
|---|---|---|
| Ano | `https://bvmf.bmfbovespa.com.br/InstDados/SerHist/COTAHIST_A<AAAA>.ZIP` | Ex.: `COTAHIST_A2025.ZIP` (carga inicial e backtest) |
| Mês | `https://bvmf.bmfbovespa.com.br/InstDados/SerHist/COTAHIST_M<MMAAAA>.ZIP` | Ex.: `COTAHIST_M092026.ZIP` |
| Dia | `https://bvmf.bmfbovespa.com.br/InstDados/SerHist/COTAHIST_D<DDMMAAAA>.ZIP` | Ex.: `COTAHIST_D27102026.ZIP` (atualização diária) |

- **Formato:** TXT de posições fixas, 245 caracteres por linha, Latin-1, quebra de linha CRLF. Registro `00` = cabeçalho, `01` = cotação, `99` = rodapé.
- **Layout dos campos usados** (posições começando em 1, validadas com o arquivo de 27/10/2026):

| Campo | Posição | Tamanho | Tipo | Uso |
|---|---|---|---|---|
| `TIPREG` | 1–2 | 2 | `"01"` | Filtrar só cotações |
| `DATA` | 3–10 | 8 | AAAAMMDD | Data do pregão |
| `CODBDI` | 11–12 | 2 | texto | `02` = lote padrão. Ignorar `96` (fracionário), `12` (FII), `14` etc. |
| `CODNEG` | 13–24 | 12 | texto | Ticker (`WEGE3`) |
| `TPMERC` | 25–27 | 3 | número | `010` = mercado à vista |
| `NOMRES` | 28–39 | 12 | texto | Nome resumido |
| `ESPECI` | 40–49 | 10 | texto | `ON`, `PN`, `PNA`, `UNT`, `DRN` (BDR)… seguido do segmento (`NM`, `N1`, `N2`) |
| `PREULT` | 109–121 | 13 | 11 inteiros + 2 decimais | **Preço de fechamento** |
| `TOTNEG` | 148–152 | 5 | inteiro | Número de negócios |
| `QUATOT` | 153–170 | 18 | inteiro | Quantidade negociada |
| `VOLTOT` | 171–188 | 18 | 16 inteiros + 2 decimais | **Volume financeiro (R$)** |
| `FATCOT` | 211–217 | 7 | inteiro | Fator de cotação (1 ou 1000). Preço unitário = `PREULT / FATCOT` |
| `CODISI` | 231–242 | 12 | texto | ISIN |

> Exemplo real (WEGE3 em 27/10/2026): `PREULT=0000000004616` → R$ 46,16; `VOLTOT=000000100392044100` → R$ 1.003.920.441,00.

- **Atenção:** os preços do COTAHIST **não são ajustados** por proventos, desdobramentos ou grupamentos. No ranking isso não importa, porque usa o preço do dia. No backtest e no acompanhamento de rentabilidade é preciso tratar eventos corporativos (RF-BKT-02).

## 3. B3 — Classificação setorial (F6)

- **Página:** https://www.b3.com.br/pt_br/produtos-e-servicos/negociacao/renda-variavel/acoes/consultas/classificacao-setorial/
- **Formato:** planilha para download manual, com hierarquia Setor Econômico → Subsetor → Segmento → empresa e código de negociação.
- **Uso:** fonte **preferencial** para os filtros de setor (financeiro e utilidade pública). Na falta dela, usar `SETOR_ATIV` da CVM (F1) com a tabela de [03 §1.2](03-especificacao-dos-calculos.md#12-exclusões-setoriais).
- Como não há link direto estável, o modo padrão é o **upload manual** (RF-ING-07).

## 4. Banco Central — SGS (F7)

API REST pública, sem chave.
- **CDI diário (% a.d.), série 12:** `https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados?formato=json&dataInicial=01/01/2025&dataFinal=31/12/2025`
- **Selic meta, série 432:** `https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json`
- **Documentação / consulta de séries:** https://www3.bcb.gov.br/sgspub/ (Sistema Gerenciador de Séries Temporais)
- Limite prático: consultas de até **10 anos** por chamada para séries diárias. O cliente deve paginar por intervalo de datas.
- **Uso:** benchmark "renda fixa sem risco", equivalente ao título do governo citado no livro (p. 24–26, p. 43).

## 5. B3 — Ibovespa (F8)

- **Página (download manual de CSV por ano):** https://www.b3.com.br/pt_br/market-data-e-indices/indices/indices-amplos/indice-ibovespa-ibovespa-estatisticas-historicas.htm
- **Uso:** benchmark de mercado. O livro compara com o S&P 500 e com a média igualmente ponderada (p. 53). O sistema também deve calcular a **média igualmente ponderada do universo** a partir do COTAHIST (RF-BKT-04).
- Modo padrão: **upload manual**. O download automático é *Could*.

## 6. Fontes secundárias (opcionais)

Use apenas como **upload manual de CSV**, nunca por *scraping* automático. Devem ser tratadas como dados **não oficiais**.

| Fonte | O que oferece | Como obter | Ref. livro |
|---|---|---|---|
| Fundamentus — https://www.fundamentus.com.br/resultado.php | Tabela com P/L, EV/EBIT, ROIC, ROE, liquidez 2 meses e valor de mercado de todas as ações | Copiar ou salvar a tabela e enviar no formato genérico (RF-ING-08) | nota 44 (p. 147) |
| Status Invest — https://statusinvest.com.br/acoes/busca-avancada | Busca avançada com botão "Download" em CSV (EV/EBIT, ROIC, liquidez…) | Download manual do CSV | — |

> Indicadores dessas fontes (como ROIC e EV/EBIT) **não seguem exatamente** a definição do livro (p. 123–124). O sistema deve exibir o aviso "Indicadores de fonte externa, calculados com metodologia própria do provedor".

---

## 7. Procedimento de upload manual (passo a passo para o usuário)

A tela de importação deve mostrar estas instruções com os links clicáveis:

1. **Demonstrações (obrigatório):** acesse https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/ITR/DADOS/ e baixe `itr_cia_aberta_<ano atual>.zip`. Repita para o ano anterior. Faça o mesmo em https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/DFP/DADOS/ para os **dois últimos anos**.
2. **Cadastro (obrigatório):** baixe https://dados.cvm.gov.br/dados/CIA_ABERTA/CAD/DADOS/cad_cia_aberta.csv.
3. **Tickers (obrigatório):** baixe `fca_cia_aberta_<ano atual>.zip` em https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/FCA/DADOS/.
4. **Cotações (obrigatório):** em https://www.b3.com.br/pt_br/market-data-e-indices/servicos-de-dados/market-data/historico/mercado-a-vista/series-historicas/, baixe a série **anual** do ano corrente (contém todos os pregões até a data) ou as séries diárias dos últimos 2 meses.
5. **Setores (recomendado):** baixe a planilha de classificação setorial em https://www.b3.com.br/pt_br/produtos-e-servicos/negociacao/renda-variavel/acoes/consultas/classificacao-setorial/.
6. Arraste os arquivos para a tela de importação. O sistema **identifica o tipo pelo nome e pelo conteúdo**, valida e mostra um resumo (empresas, períodos, datas) antes de confirmar.
