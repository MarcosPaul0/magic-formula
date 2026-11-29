# Prova com dados reais da E2 (T34)

Gerada por `pnpm --filter api proof:universe` sobre uma cópia temporária de `data/app.db`, apagada ao final. `data/` não foi alterada. Na cópia, o cadastro (809 empresas) e o FCA (469 tickers) de `data/raw` são reimportados (AD-009). Data-base 2026-10-30, parâmetros padrão, leitura por `GET /api/v1/universe`.

## CHK-01: elegíveis e excluídas

Elegíveis: **109**. Excluídas: **414**.

| Motivo | Empresas |
|---|---|
| `baixa_liquidez` | 53 |
| `dados_desatualizados` | 11 |
| `dados_incompletos` | 45 |
| `nao_listada` | 150 |
| `recuperacao_judicial` | 1 |
| `sem_ticker_acao` | 47 |
| `setor_financeiro` | 42 |
| `setor_utilidade_publica` | 39 |
| `valor_mercado_abaixo_minimo` | 26 |

## CHK-02: PASSOU

| Empresa | Ticker | Desfecho | Valor de mercado | Evidência da exclusão |
|---|---|---|---|---|
| Ambev | ABEV3 | elegível | R$ 225.61 bi | - |
| Vale | VALE3 | elegível | R$ 252.57 bi | - |
| CSN | CSNA3 | elegível | R$ 5.15 bi | - |
| Klabin | KLBN11 | elegível | R$ 21.33 bi | - |

## CHK-03: PASSOU

Tempo de 3 leituras seguidas pelo endpoint, em ms: 1411, 1024, 1256. Limite da RNF-DES-01: 5000 ms.

## Elegíveis com `quantidade_acoes_inferida`: 26

| Ticker | Empresa | Valor de mercado | VM/PL |
|---|---|---|---|
| ABEV3 | AMBEV S.A. | R$ 225.61 bi | 2.538 |
| ASAI3 | SENDAS DISTRIBUIDORA S.A. | R$ 10.55 bi | 1.662 |
| BRAP4 | BRADESPAR S/A | R$ 7.01 bi | 0.871 |
| CBAV3 | COMPANHIA BRASILEIRA DE ALUMINIO | R$ 7.34 bi | 1.387 |
| CYRE3 | CYRELA BRAZIL REALTY S.A.EMPREEND E PART | R$ 7.37 bi | 0.592 |
| DXCO3 | DEXCO S.A. | R$ 4.15 bi | 0.560 |
| ECOR3 | ECORODOVIAS INFRAESTRUTURA E LOGÍSTICA S.A. | R$ 3.40 bi | 0.773 |
| EMBJ3 | EMBRAER S.A. | R$ 70.91 bi | 3.576 |
| EUCA4 | EUCATEX S.A. INDUSTRIA E COMERCIO | R$ 1.78 bi | 0.588 |
| FRAS3 | FRASLE MOBILITY S.A. | R$ 5.65 bi | 2.227 |
| GRND3 | GRENDENE SA | R$ 3.21 bi | 1.000 |
| HBSA3 | HIDROVIAS DO BRASIL S.A. | R$ 4.01 bi | 1.920 |
| KEPL3 | KEPLER WEBER SA | R$ 1.09 bi | 1.362 |
| LREN3 | LOJAS RENNER SA | R$ 8.63 bi | 0.833 |
| MILS3 | MILLS LOCAÇÃO, SERVIÇOS E LOGÍSTICA S.A. | R$ 3.55 bi | 1.879 |
| MRVE3 | MRV ENGENHARIA E PARTICIPAÇÕES S/A | R$ 2.28 bi | 0.438 |
| MYPK3 | IOCHPE MAXION SA | R$ 1.22 bi | 0.260 |
| NATU3 | NATURA COSMETICOS SA | R$ 6.68 bi | 0.531 |
| RANI3 | IRANI PAPEL E EMBALAGEM S.A. | R$ 1.74 bi | 1.218 |
| RAPT4 | RANDONCORP S.A. | R$ 1.72 bi | 0.377 |
| TEND3 | CONSTRUTORA TENDA S/A | R$ 1.15 bi | 0.749 |
| TUPY3 | TUPY SA | R$ 1.90 bi | 0.825 |
| VALE3 | VALE S.A. | R$ 252.57 bi | 1.254 |
| VBBR3 | VIBRA ENERGIA S/A | R$ 35.41 bi | 1.497 |
| VULC3 | VULCABRAS S.A. | R$ 3.62 bi | 1.365 |
| YDUQ3 | YDUQS PARTICIPACOES S.A. | R$ 2.27 bi | 0.771 |

## Elegíveis com `quantidade_acoes_suspeita`: 3

| Ticker | Empresa | Valor de mercado | VM/PL |
|---|---|---|---|
| AZUL3 | AZUL S.A. | R$ 3.86 bi | -0.749 |
| JALL3 | JALLES MACHADO S.A. | R$ 6.40 bi | 3.306 |
| LAVV3 | LAVVI EMPREENDIMENTOS IMOBILIÁRIOS S.A | R$ 14.64 bi | 8.520 |

<!-- análise manual: a prova preserva o texto abaixo desta linha -->

## Defeitos que só os dados reais mostraram

- `5f4b0c3`: o `select` aninhado de `shareCount` estourava o limite de parâmetros, e `GET /api/v1/universe` respondia 500 com a base real (4385 demonstrações). As fixtures eram pequenas demais para mostrar isso.
- AD-009 (`6bd8503`, `6d0f113`): o importador descartava quem não tinha `TP_MERC = BOLSA`, e empresas líquidas sumiam das duas listas. Dos 14 tickers líquidos sem empresa, agora nenhum fica sem:
  - elegíveis: GGPS3, TTEN3, RECV3, AUAU3, VTRU3, OBTC3, FIQE3, RANI3, MLAS3;
  - excluídas com motivo: BRBI11 (`setor_financeiro`); ALLD3, VVEO3 e AZTE3 (`valor_mercado_abaixo_minimo`);
  - fora das duas listas: Raízen (RAIZ4). O FCA dá fim de negociação em 2021-09-10 e `TP_MERC` vazio, então fica em UNI-24. A empresa também está em recuperação extrajudicial. Decisão do usuário: fica de fora da tabela de correções.

## Cruzamento de `sem_ticker_acao` com o COTAHIST

Nenhuma das 47 tem ticker líquido (média ≥ R$ 1 mi/dia), então a tabela de correções não ganhou caso por este cruzamento. `OBTC` e `MLAS` entraram por TKR-06, e cada um aparece só sob um CNPJ no FCA.

| Caso | Quem | Situação no COTAHIST |
|---|---|---|
| Código inválido no FCA, cotada e ilíquida | CEMEPE (MAPT), Trevisa (LUXM4, R$ 0,02 mi), Nordon (NORD3), Plascar (PLAS3), Haga (HAGA3/4, R$ 0,04 mi), Embpar (EPAR3, R$ 0,02 mi), Marisa (AMAR3, R$ 0,26 mi), B100 (B1003, R$ 0,01 mi) | Abaixo de R$ 1 mi/dia: de fora |
| Só dívida no FCA | CESP, Celpe, Cosern, Cielo, Concessionárias, Energisa (distribuidoras), EDP, CPFL (subsidiárias), Light SESA e outras | Subsidiárias ou empresas sem ação cotada: de fora |
| Saiu da bolsa ou virou outra | BRF (fim em 2025-09-22), Maestro (fim em 2024-09-26), Refinaria de Manguinhos (fim em 2026-09-25), JBS (FCA só com debêntures) | Sem cotação com o código antigo: de fora |
| Código no FCA, sem cotação em 2026 | BRQ (`BRQB`), Eurofarma (`EUFA`), Iguá (`023175`), You Inc (vazio) | Sem cotação: de fora |

JBS fica registrada como dúvida: não há ticker dela no COTAHIST lido, e o sistema não a identifica por BDR. Não entrou na tabela.

## Anomalias da fonte (registradas, sem regra nova)

| Ticker | O que a CVM traz | Efeito |
|---|---|---|
| LAVV3 | 195.434.352 ações no 1T26 e 1.954.343.520 no 2T26. Fechamento 14,26 em 31/03, 11,48 em 30/06 e 7,49 em 30/10, sem queda de ÷10. PL de R$ 1,72 bi | Parece digitação ×10. VM inflado para R$ 14,64 bi, VM/PL 8,52. Marcada como suspeita |
| JALL3 | 303.541.864 ações na DFP de 31/03/26 e 3.035.418.640 no 1T do exercício (30/06/26). Fechamento 3,57 e 2,21 | Mesmo padrão ×10. VM R$ 6,40 bi, VM/PL 3,31. Marcada como suspeita |
| SAUD3 | 545.825.286 ações no 1T26 e 2.924.199.731 no 2T26 e no 3T26. VM R$ 41,22 bi | **Não está marcada.** O salto foi no 2T, e a demonstração vigente (3T) repete o total. Pode ser evento societário; não confirmei |
| AZUL3 | 54.730.851.778.811 ações no 1T26 e 368.557.924 no 2T26. PL negativo | A marcação vem do total absurdo do 1T. O total do 2T parece coerente com VM R$ 3,86 bi; não confirmei |
| TFCO4 | 877.251.375 ON sem ticker cotado e 65.492.864 PN, estáveis. PL R$ 0,62 bi. VM/PL 14,98 | Sem salto. A ON é avaliada pelo preço da PN (`preco_estimado`), e isso pode inflar o VM de R$ 9,22 bi. Não confirmei o valor; entra na conferência se o usuário quiser |
| WEGE3 | VM/PL 9,50, ações estáveis | Sem indício de erro: é o que o mercado paga |
| RAPT4 | 349.724.671 ações na DFP 2025 e 349.725 a partir do 1T26 | Mudou a escala informada. O salto já ficou para trás, e AD-005 infere ×1.000 no vigente |
| CMIN3 | 54.320.445.380 ações na DFP 2025 e 5.432.044.538 no 1T26 | Salto antigo; o total vigente é coerente com VM R$ 26,26 bi |

Limite de AD-010 visto aqui: a marcação compara só com a demonstração imediatamente anterior. Quando o próximo ITR repetir o total, LAVV3 e JALL3 perdem a marcação, como já aconteceu com SAUD3.

Elegíveis com VM/PL > 8: LAVV3, WEGE3 e TFCO4, tratadas acima.

### Valores extremos que têm causa conhecida

- **BRAP4, ROC 625,48.** É holding: EBIT de R$ 526 mi, quase todo de equivalência patrimonial, sobre capital tangível de cerca de R$ 1 mi. O número está certo pela fórmula, e a fórmula não serve bem a holdings.
- **EY negativo.** AGRO3, JALL3, LWSA3, OBTC3, TUPY3 e USIM5 têm EBIT LTM ≤ 0 e seguem elegíveis, porque a marcação `ebit_negativo` é da E3 (spec, Out of Scope). OBTC3 é o caso extremo: EBIT de −R$ 1,07 bi e ROC −1448,61.
- **HAPV3, VM/PL 0,042.** Fica logo acima do limiar 0,03 e sem inferência. 475 mi de ações a R$ 4,20 dão R$ 2,0 bi; o PL é de R$ 48 bi.
- **GFSA3 em `dados_desatualizados`.** Líquida (R$ 2,6 mi/dia), mas a última demonstração é de 31/03/2026, 213 dias antes da data-base, acima do limite de 200.

## Reimportação fora da prova

A idempotência da importação é por hash do arquivo e versão do parser (UNI-25). Com o parser em `cvm-company@2`, reenviar em `data/app.db` o mesmo `cad_cia_aberta.csv` importado pela versão anterior importa o arquivo de novo, e AD-009 passa a valer ali. Só é ignorado (`SKIPPED`) o arquivo com o mesmo hash e a mesma versão. A prova reimporta direto pela pipeline, só na cópia, para regravar o cadastro e o FCA seja qual for o histórico da cópia.

## Como repetir

`pnpm --filter api proof:universe`. Os números do cálculo se repetem; os tempos variam.
