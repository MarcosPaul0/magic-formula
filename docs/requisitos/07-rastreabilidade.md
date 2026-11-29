# 07 — Matriz de Rastreabilidade (Requisito ↔ Livro)

Liga cada requisito à regra da metodologia ([01](01-metodologia-do-livro.md)) e à página do PDF `docs/magic-formula.pdf`. A coluna **Status** deve ser atualizada a cada etapa (RNF-MAN-05) com um destes valores: `Pendente`, `Em andamento`, `Implementado`, `Verificado`.

- **Origem "Livro"**: o requisito implementa diretamente uma regra do livro.
- **Origem "Adaptação B3"**: é uma decisão de projeto para o mercado brasileiro e tem justificativa própria.
- **Origem "Sistema"**: requisito técnico ou de produto, sem regra correspondente no livro.

## Requisitos funcionais

| Requisito | Etapa | Origem | Regra (01) | Páginas do livro | Status |
|---|---|---|---|---|---|
| RF-ING-01 | E1 | Livro + Sistema | M-03 | nota 48 (p. 148) — LTM e balanço mais recente | Implementado |
| RF-ING-02 | E1 | Livro | M-04 | nota 11 (p. 139) — empresas listadas na B3 | Implementado |
| RF-ING-03 | E1 | Livro | M-04 | p. 105; nota 47 (p. 147) — excluir estrangeiras/BDR | Implementado |
| RF-ING-04 | E1 | Livro | M-03, M-04 | nota 48 (p. 148) — preço de fechamento; liquidez | Implementado |
| RF-ING-05 | E1 | Adaptação B3 | M-07 | p. 24–26, p. 43 — comparação com título do governo | Implementado |
| RF-ING-06 | E1 | Adaptação B3 | M-07 | p. 53 — comparação com média de mercado / índice | Implementado |
| RF-ING-07 | E1 | Sistema | — | — | Implementado |
| RF-ING-08 | E7 | Livro | M-06 | nota 44 (p. 147) — Fundamentus/Guiainvest | Pendente |
| RF-ING-09 | E1 | Sistema | — | — | Implementado |
| RF-ING-10 | E1 | Sistema | — | — | Implementado |
| RF-UNI-01 | E2 | Livro | M-04 | p. 51; p. 105; notas 12 (p. 139) e 48 (p. 148) | Implementado |
| RF-UNI-02 | E2 | Livro | M-04 | p. 105; nota 48 (p. 148) — financeiras e utilities | Implementado |
| RF-UNI-03 | E2 | Livro + Adaptação B3 | M-04 | p. 55–56; p. 103–104 (Passo 2); nota 48 | Implementado |
| RF-UNI-04 | E2 | Sistema | M-04 | — | Implementado |
| RF-UNI-05 | E2 | Livro | M-04 | p. 105 — eliminar quem divulgou lucros na última semana | Implementado |
| RF-IND-01 | E2 | Livro | M-03 | p. 123; nota 48 (p. 148) | Implementado |
| RF-IND-02 | E2 | Livro | M-01, M-03 | p. 45–46; p. 123–124 | Implementado |
| RF-IND-03 | E2 | Livro | M-03 | p. 124; nota 50 (p. 148) | Implementado |
| RF-IND-04 | E2 | Livro | M-01, M-03 | p. 43–44; p. 124–126 | Implementado |
| RF-IND-05 | E3 | Sistema | M-03 | — | Implementado |
| RF-RNK-01 | E3 | Livro | M-02 | p. 51–52; nota 13 (p. 139) | Implementado |
| RF-RNK-02 | E3 | Livro + Sistema | M-02, M-05 | p. 51–52; p. 102 (~30 ações) | Implementado |
| RF-RNK-03 | E3 | Sistema | — | — | Implementado |
| RF-RNK-04 | E3 | Sistema | — | — | Implementado |
| RF-CAR-01 | E4 | Livro | M-05 | p. 102; p. 104 (Passos 4–5) | Implementado |
| RF-CAR-02 | E4 | Livro | M-05 | p. 103–104 (5–7 ações a cada 2–3 meses; 20–33% do capital) | Implementado |
| RF-CAR-03 | E4 | Livro | M-05 | p. 104 (Passo 4); p. 109–110 | Implementado |
| RF-CAR-04 | E4 | Sistema | M-07 | p. 120 — "registros a serem mantidos" | Implementado |
| RF-CAR-05 | E4 | Livro + Adaptação | M-05 | p. 104 (Passo 6); p. 58 (manter 1 ano) | Pendente |
| RF-CAR-06 | E4 | Adaptação B3 | M-05 | nota 43 (p. 147) — IR no Brasil | Pendente |
| RF-CAR-07 | E4 | Livro | M-05 | p. 109–110 — não escolher a dedo | Implementado |
| RF-CAR-08 | E5 | Sistema | M-05 | nota 35 (p. 146) — conta previdência | Pendente |
| RF-REV-01 | E4 | Livro | M-05, M-07 | p. 104 (Passos 5–7); p. 79–80 | Pendente |
| RF-REV-02 | E4 | Livro | M-07 | p. 120 — "momentos de agir a serem lembrados" | Pendente |
| RF-REV-03 | E4 | Adaptação B3 | M-03 | nota 48 (p. 148) — dados mais recentes | Pendente |
| RF-REV-04 | E4 | Sistema | M-07 | p. 120 | Pendente |
| RF-REV-05 | E4 | Livro | M-07 | p. 120; p. 80 | Pendente |
| RF-REV-06 | E4 | Livro | M-05, M-07 | p. 104 (Passo 7); p. 68 | Pendente |
| RF-ACO-01 | E5 | Sistema | — | — | Pendente |
| RF-ACO-02 | E5 | Sistema | — | — | Pendente |
| RF-ACO-03 | E5 | Livro | M-07 | p. 53; p. 79–80; p. 111 | Pendente |
| RF-ACO-04 | E5 | Livro | M-07 | p. 68; p. 120 | Pendente |
| RF-EDU-01 | E3 | Livro | M-01 a M-03 | Cap. 5 (p. 41–47); Cap. 6 (p. 48–53); Apêndice (p. 123–126) | Implementado |
| RF-EDU-02 | E4 | Livro | M-07 | p. 68; p. 78; p. 109; p. 111; nota 24 (p. 143) | Implementado |
| RF-EDU-03 | E5 | Livro | M-07 | p. 115; p. 68 | Pendente |
| RF-EDU-04 | E3 | Sistema | — | — | Implementado |
| RF-BKT-01 | E6 | Livro | M-08 | nota 10 (p. 139); nota 17 (p. 141); nota 19 (p. 143) | Pendente |
| RF-BKT-02 | E6 | Sistema | M-08 | — | Pendente |
| RF-BKT-03 | E6 | Livro | M-07, M-08 | p. 58–59 (Tabela 7.2); p. 116–117 (Tabela A.2) | Pendente |
| RF-BKT-04 | E6 | Livro | M-07, M-08 | p. 53 (Tabela 6.1); p. 56–57 (Tabela 7.1); p. 78 | Pendente |
| RF-ALT-01 | E7 | Livro | M-06 | p. 105; nota 45 (p. 147) | Pendente |
| RF-ALT-02 | E7 | Sistema | M-06 | — | Pendente |
| RF-CFG-01 | E2 | Sistema | — | — | Implementado |
| RF-CFG-02 | E4 | Sistema | — | — | Implementado |
| RF-EXP-01 | E3 | Sistema | — | — | Implementado |
| RF-EXP-02 | E4 | Sistema | M-07 | p. 120 | Implementado |
| RF-EXP-03 | E4 | Sistema | M-07 | p. 120 | Pendente |
| RF-EXP-04 | E5 | Sistema | — | — | Pendente |

### Situação da E2: aberta

A E2 continua aberta até o usuário preencher `.specs/features/e2-universo-indicadores/conferencia-10-empresas.md` com o valor de mercado publicado pela B3 e a conferência de 2 ou 3 documentos no ENET (RNF-PRE-04, AD-008).

O que falta nos requisitos marcados como `Implementado`:

| Requisito | O que falta | Etapa |
|---|---|---|
| RF-UNI-02 CA1 | O aviso de divergência está na tela de configurações; o efeito sobre o ranking chega com o ranking | E3 |
| RF-UNI-03 | Mudar o preset já recalcula o universo; recalcular o ranking depende do ranking | E3 |
| RF-UNI-05 | A marcação e `isPurchaseBlocked` existem; impedir a compra é da carteira | E4 |
| RF-IND-02 | CGL e capital tangível são calculados a cada leitura; guardar os valores chega com os snapshots | E3 |

## Status dos requisitos não funcionais da E2

| Requisito | Status | Observação |
|---|---|---|
| RNF-PRE-01 | Implementado | Decimal em todo o cálculo |
| RNF-PRE-03 | Implementado | Fundamentos e cotações até a data-base |
| RNF-PRE-04 | Pendente | Aguarda o preenchimento do usuário. A conferência das contas da CVM fechou com diferença 0 |
| RNF-QUA-01 | Implementado | Domínio de `screening` e arquivos novos de `market-data`: 100% de linhas e 98,27% de branches |
| RNF-QUA-02 | Implementado | Casos de referência da E2 |

## Requisitos não funcionais com base no livro

| Requisito | Regra (01) | Páginas | Observação |
|---|---|---|---|
| RNF-PRE-03 (point-in-time) | M-08 | nota 10 (p. 139) | Mesma base "Point in Time" do estudo |
| RNF-USA-05 (simplicidade) | M-07 | p. 120 | A dificuldade prática é lembrar, comprar e registrar |
| RNF-LEG-04 (direitos autorais) | — | p. 4 (ficha: "Nenhuma parte desta publicação poderá ser reproduzida...") | Citar páginas e não reproduzir o livro |

## Itens do livro **não** implementados (e por quê)

| Item do livro | Páginas | Motivo |
|---|---|---|
| Venda a descoberto do Grupo 10 (*long/short*) | p. 117–118 | O próprio livro mostra que levaria à perda total em 2000 |
| Escolher apenas "algumas" ações do topo por análise própria | p. 88; p. 109–110 | O livro não encontrou maneira confiável. O sistema registra o desvio (RF-CAR-07), mas não automatiza a escolha |
| Avaliação por lucros "normalizados" e projeções (Cap. 11) | p. 84–89 | Exige previsão. Está fora do escopo de uma ferramenta mecânica |
| Ajuste fiscal de dias antes ou depois de 1 ano | p. 102, p. 104 | Sem efeito no IR brasileiro (nota 43). Fica disponível só como modo "EUA didático" |
| Faixas de tamanho em dólar (50 mi / 200 mi / 1 bi) | p. 56, p. 103–104 | Convertidas em presets em reais (Adaptação B3, [03 §1.4](03-especificacao-dos-calculos.md#14-tamanho-mínimo-valor-de-mercado)) |
