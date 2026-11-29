# Conferência de 10 empresas (RNF-PRE-04)

**Status: Aguardando o preenchimento do usuário**

Data-base 2026-10-30. Gerado por `conferencia/recalcula.py`, que lê os arquivos oficiais de `data/raw` e não usa o sistema nem `data/app.db`; a única entrada que não vem deles é a premissa de escala descrita abaixo. A coluna Sistema vem de `GET /api/v1/universe` e da facade, gravados pela prova real. Valores em reais.

## Premissa de escala das ações

O script multiplica por 1.000 as ações de ABEV3, EMBJ3, VALE3. É uma premissa escolhida à mão, porque a composição do capital não tem coluna de escala. A evidência vem dos documentos oficiais: a quantidade da composição do capital do ITR/DFP, o fechamento do COTAHIST e o patrimônio líquido (conta 2.03). Sem o fator, o valor de mercado fica muito abaixo do patrimônio:

| Ticker | Ações informadas | Preço | VM sem o fator | PL (2.03) | VM/PL sem o fator |
|---|---:|---:|---:|---:|---:|
| VALE3 | 4.072.366 | 62.02 | 252.568.139,32 | 201.467.000.000,00 | 0.0013 |
| ABEV3 | 15.452.795 | 14.6 | 225.610.807,00 | 88.893.165.000,00 | 0.0025 |
| EMBJ3 | 711.833 | 99.62 | 70.912.803,46 | 19.830.679.000,00 | 0.0036 |

A diferença 0 nessas três empresas **não prova AD-005 sozinha**: o script e o sistema partem da mesma leitura da escala, então concordar entre si não mostra que ela está certa. Quem prova é a comparação com o valor de mercado publicado pela B3, na seção de preenchimento abaixo.

## Contas da CVM e valor de mercado

Divergências entre o script e o sistema: **0**.

### WEGE3 (84429695000111)

Documento: ITR v1, `DT_REFER` 2026-09-30, `DT_RECEB` 2026-10-21, escopo con. [Abrir no ENET](http://www.rad.cvm.gov.br/ENETCONSULTA/frmDownloadDocumento.aspx?CodigoInstituicao=1&NumeroSequencialDocumento=161774).
Sistema: elegível, QUARTERLY v1, `DT_REFER` 2026-09-30. Marcações: nenhuma.
Ações em circulação informadas: ON 4.195.829.691, PN 0, multiplicadas por 1. Preços: ON 48.36, PN -.
Termos do EBIT: YTD 5.887.920.000,00; Anual ano anterior 7.998.741.000,00; YTD ano anterior 6.002.174.000,00.

| Item | CVM/B3 (script) | Sistema | Diferença |
|---|---:|---:|---:|
| EBIT LTM | 7.884.487.000,00 | 7.884.487.000,00 | 0,00 |
| Imobilizado (1.02.03) | 12.770.393.000,00 | 12.770.393.000,00 | 0,00 |
| Empréstimos CP (2.01.04) | 1.917.755.000,00 | 1.917.755.000,00 | 0,00 |
| Empréstimos LP (2.02.01) | 1.836.690.000,00 | 1.836.690.000,00 | 0,00 |
| Caixa (1.01.01) | 5.484.016.000,00 | 5.484.016.000,00 | 0,00 |
| Aplicações (1.01.02) | 855.431.000,00 | 855.431.000,00 | 0,00 |
| Valor de mercado | 202.910.323.856,76 | 202.910.323.856,76 | 0,00 |

### PETR4 (33000167000101)

Documento: ITR v1, `DT_REFER` 2026-06-30, `DT_RECEB` 2026-08-06, escopo con. [Abrir no ENET](http://www.rad.cvm.gov.br/ENETCONSULTA/frmDownloadDocumento.aspx?CodigoInstituicao=1&NumeroSequencialDocumento=160282).
Sistema: elegível, QUARTERLY v1, `DT_REFER` 2026-06-30. Marcações: nenhuma.
Ações em circulação informadas: ON 7.442.231.382, PN 5.446.501.379, multiplicadas por 1. Preços: ON 60.01, PN 52.71.
Termos do EBIT: YTD 113.626.000.000,00; Anual ano anterior 145.628.000.000,00; YTD ano anterior 73.508.000.000,00.

| Item | CVM/B3 (script) | Sistema | Diferença |
|---|---:|---:|---:|
| EBIT LTM | 185.746.000.000,00 | 185.746.000.000,00 | 0,00 |
| Imobilizado (1.02.03) | 961.265.000.000,00 | 961.265.000.000,00 | 0,00 |
| Empréstimos CP (2.01.04) | 60.490.000.000,00 | 60.490.000.000,00 | 0,00 |
| Empréstimos LP (2.02.01) | 306.043.000.000,00 | 306.043.000.000,00 | 0,00 |
| Caixa (1.01.01) | 33.560.000.000,00 | 33.560.000.000,00 | 0,00 |
| Aplicações (1.01.02) | 20.204.000.000,00 | 20.204.000.000,00 | 0,00 |
| Valor de mercado | 733.693.392.920,91 | 733.693.392.920,91 | 0,00 |

### VALE3 (33592510000154)

Documento: ITR v3, `DT_REFER` 2026-06-30, `DT_RECEB` 2026-07-31, escopo con. [Abrir no ENET](http://www.rad.cvm.gov.br/ENETCONSULTA/frmDownloadDocumento.aspx?CodigoInstituicao=1&NumeroSequencialDocumento=159978).
Sistema: elegível, QUARTERLY v3, `DT_REFER` 2026-06-30. Marcações: quantidade_acoes_inferida.
Ações em circulação informadas: ON 4.072.366, PN 0, multiplicadas por 1000. Preços: ON 62.02, PN -.
Termos do EBIT: YTD 24.010.000.000,00; Anual ano anterior 31.969.000.000,00; YTD ano anterior 21.869.000.000,00.

| Item | CVM/B3 (script) | Sistema | Diferença |
|---|---:|---:|---:|
| EBIT LTM | 34.110.000.000,00 | 34.110.000.000,00 | 0,00 |
| Imobilizado (1.02.03) | 240.188.000.000,00 | 240.188.000.000,00 | 0,00 |
| Empréstimos CP (2.01.04) | 6.534.000.000,00 | 6.534.000.000,00 | 0,00 |
| Empréstimos LP (2.02.01) | 91.500.000.000,00 | 91.500.000.000,00 | 0,00 |
| Caixa (1.01.01) | 28.871.000.000,00 | 28.871.000.000,00 | 0,00 |
| Aplicações (1.01.02) | 971.000.000,00 | 971.000.000,00 | 0,00 |
| Valor de mercado | 252.568.139.320,00 | 252.568.139.320,00 | 0,00 |

### ABEV3 (07526557000100)

Documento: ITR v1, `DT_REFER` 2026-06-30, `DT_RECEB` 2026-07-30, escopo con. [Abrir no ENET](http://www.rad.cvm.gov.br/ENETCONSULTA/frmDownloadDocumento.aspx?CodigoInstituicao=1&NumeroSequencialDocumento=159791).
Sistema: elegível, QUARTERLY v1, `DT_REFER` 2026-06-30. Marcações: quantidade_acoes_inferida.
Ações em circulação informadas: ON 15.452.795, PN 0, multiplicadas por 1000. Preços: ON 14.6, PN -.
Termos do EBIT: YTD 10.813.317.000,00; Anual ano anterior 23.423.386.000,00; YTD ano anterior 10.106.388.000,00.

| Item | CVM/B3 (script) | Sistema | Diferença |
|---|---:|---:|---:|
| EBIT LTM | 24.130.315.000,00 | 24.130.315.000,00 | 0,00 |
| Imobilizado (1.02.03) | 25.644.209.000,00 | 25.644.209.000,00 | 0,00 |
| Empréstimos CP (2.01.04) | 1.073.602.000,00 | 1.073.602.000,00 | 0,00 |
| Empréstimos LP (2.02.01) | 1.875.358.000,00 | 1.875.358.000,00 | 0,00 |
| Caixa (1.01.01) | 16.610.779.000,00 | 16.610.779.000,00 | 0,00 |
| Aplicações (1.01.02) | 1.735.617.000,00 | 1.735.617.000,00 | 0,00 |
| Valor de mercado | 225.610.807.000,00 | 225.610.807.000,00 | 0,00 |

### SUZB3 (16404287000155)

Documento: ITR v1, `DT_REFER` 2026-06-30, `DT_RECEB` 2026-08-12, escopo con. [Abrir no ENET](http://www.rad.cvm.gov.br/ENETCONSULTA/frmDownloadDocumento.aspx?CodigoInstituicao=1&NumeroSequencialDocumento=160523).
Sistema: elegível, QUARTERLY v1, `DT_REFER` 2026-06-30. Marcações: nenhuma.
Ações em circulação informadas: ON 1.233.136.722, PN 0, multiplicadas por 1. Preços: ON 50.14, PN -.
Termos do EBIT: YTD 4.563.767.000,00; Anual ano anterior 10.649.009.000,00; YTD ano anterior 5.134.179.000,00.

| Item | CVM/B3 (script) | Sistema | Diferença |
|---|---:|---:|---:|
| EBIT LTM | 10.078.597.000,00 | 10.078.597.000,00 | 0,00 |
| Imobilizado (1.02.03) | 68.910.058.000,00 | 68.910.058.000,00 | 0,00 |
| Empréstimos CP (2.01.04) | 4.327.219.000,00 | 4.327.219.000,00 | 0,00 |
| Empréstimos LP (2.02.01) | 88.378.903.000,00 | 88.378.903.000,00 | 0,00 |
| Caixa (1.01.01) | 16.645.571.000,00 | 16.645.571.000,00 | 0,00 |
| Aplicações (1.01.02) | 9.623.714.000,00 | 9.623.714.000,00 | 0,00 |
| Valor de mercado | 61.829.475.241,08 | 61.829.475.241,08 | 0,00 |

### RENT3 (16670085000155)

Documento: ITR v1, `DT_REFER` 2026-06-30, `DT_RECEB` 2026-08-06, escopo con. [Abrir no ENET](http://www.rad.cvm.gov.br/ENETCONSULTA/frmDownloadDocumento.aspx?CodigoInstituicao=1&NumeroSequencialDocumento=160258).
Sistema: elegível, QUARTERLY v1, `DT_REFER` 2026-06-30. Marcações: nenhuma.
Ações em circulação informadas: ON 1.064.036.631, PN 40.578.291, multiplicadas por 1. Preços: ON 27.85, PN 27.3.
Termos do EBIT: YTD 5.057.397.000,00; Anual ano anterior 7.811.656.000,00; YTD ano anterior 4.084.407.000,00.

| Item | CVM/B3 (script) | Sistema | Diferença |
|---|---:|---:|---:|
| EBIT LTM | 8.784.646.000,00 | 8.784.646.000,00 | 0,00 |
| Imobilizado (1.02.03) | 56.439.593.000,00 | 56.439.593.000,00 | 0,00 |
| Empréstimos CP (2.01.04) | 4.711.650.000,00 | 4.711.650.000,00 | 0,00 |
| Empréstimos LP (2.02.01) | 39.924.494.000,00 | 39.924.494.000,00 | 0,00 |
| Caixa (1.01.01) | 1.799.120.000,00 | 1.799.120.000,00 | 0,00 |
| Aplicações (1.01.02) | 8.350.240.000,00 | 8.350.240.000,00 | 0,00 |
| Valor de mercado | 30.741.207.517,65 | 30.741.207.517,65 | 0,00 |

### GGBR4 (33611500000119)

Documento: ITR v1, `DT_REFER` 2026-06-30, `DT_RECEB` 2026-08-04, escopo con. [Abrir no ENET](http://www.rad.cvm.gov.br/ENETCONSULTA/frmDownloadDocumento.aspx?CodigoInstituicao=1&NumeroSequencialDocumento=160130).
Sistema: elegível, QUARTERLY v1, `DT_REFER` 2026-06-30. Marcações: nenhuma.
Ações em circulação informadas: ON 717.010.819, PN 1.246.169.820, multiplicadas por 1. Preços: ON 21.48, PN 25.13.
Termos do EBIT: YTD 4.166.316.000,00; Anual ano anterior 3.739.068.000,00; YTD ano anterior 2.871.243.000,00.

| Item | CVM/B3 (script) | Sistema | Diferença |
|---|---:|---:|---:|
| EBIT LTM | 5.034.141.000,00 | 5.034.141.000,00 | 0,00 |
| Imobilizado (1.02.03) | 32.283.184.000,00 | 32.283.184.000,00 | 0,00 |
| Empréstimos CP (2.01.04) | 629.750.000,00 | 629.750.000,00 | 0,00 |
| Empréstimos LP (2.02.01) | 12.928.339.000,00 | 12.928.339.000,00 | 0,00 |
| Caixa (1.01.01) | 5.155.232.000,00 | 5.155.232.000,00 | 0,00 |
| Aplicações (1.01.02) | 285.262.000,00 | 285.262.000,00 | 0,00 |
| Valor de mercado | 46.717.639.968,72 | 46.717.639.968,72 | 0,00 |

### RADL3 (61585865000151)

Documento: ITR v2, `DT_REFER` 2026-06-30, `DT_RECEB` 2026-08-04, escopo con. [Abrir no ENET](http://www.rad.cvm.gov.br/ENETCONSULTA/frmDownloadDocumento.aspx?CodigoInstituicao=1&NumeroSequencialDocumento=160153).
Sistema: elegível, QUARTERLY v2, `DT_REFER` 2026-06-30. Marcações: nenhuma.
Ações em circulação informadas: ON 1.748.536.237, PN 0, multiplicadas por 1. Preços: ON 15.22, PN -.
Termos do EBIT: YTD 1.307.507.000,00; Anual ano anterior 2.743.567.000,00; YTD ano anterior 1.144.221.000,00.

| Item | CVM/B3 (script) | Sistema | Diferença |
|---|---:|---:|---:|
| EBIT LTM | 2.906.853.000,00 | 2.906.853.000,00 | 0,00 |
| Imobilizado (1.02.03) | 7.434.144.000,00 | 7.434.144.000,00 | 0,00 |
| Empréstimos CP (2.01.04) | 365.266.000,00 | 365.266.000,00 | 0,00 |
| Empréstimos LP (2.02.01) | 3.087.383.000,00 | 3.087.383.000,00 | 0,00 |
| Caixa (1.01.01) | 536.501.000,00 | 536.501.000,00 | 0,00 |
| Aplicações (1.01.02) | 116.449.000,00 | 116.449.000,00 | 0,00 |
| Valor de mercado | 26.612.721.527,14 | 26.612.721.527,14 | 0,00 |

### KLBN11 (89637490000145)

Documento: ITR v1, `DT_REFER` 2026-06-30, `DT_RECEB` 2026-08-05, escopo con. [Abrir no ENET](http://www.rad.cvm.gov.br/ENETCONSULTA/frmDownloadDocumento.aspx?CodigoInstituicao=1&NumeroSequencialDocumento=160160).
Sistema: elegível, QUARTERLY v1, `DT_REFER` 2026-06-30. Marcações: nenhuma.
Ações em circulação informadas: ON 2.295.083.458, PN 3.857.811.875, multiplicadas por 1. Preços: ON 3.56, PN 3.41.
Termos do EBIT: YTD 846.354.000,00; Anual ano anterior 4.480.349.000,00; YTD ano anterior 2.212.810.000,00.

| Item | CVM/B3 (script) | Sistema | Diferença |
|---|---:|---:|---:|
| EBIT LTM | 3.113.893.000,00 | 3.113.893.000,00 | 0,00 |
| Imobilizado (1.02.03) | 30.224.700.000,00 | 30.224.700.000,00 | 0,00 |
| Empréstimos CP (2.01.04) | 2.238.821.000,00 | 2.238.821.000,00 | 0,00 |
| Empréstimos LP (2.02.01) | 32.620.929.000,00 | 32.620.929.000,00 | 0,00 |
| Caixa (1.01.01) | 9.321.549.000,00 | 9.321.549.000,00 | 0,00 |
| Aplicações (1.01.02) | 787.211.000,00 | 787.211.000,00 | 0,00 |
| Valor de mercado | 21.325.635.604,23 | 21.325.635.604,23 | 0,00 |

### EMBJ3 (07689002000189)

Documento: ITR v1, `DT_REFER` 2026-06-30, `DT_RECEB` 2026-08-10, escopo con. [Abrir no ENET](http://www.rad.cvm.gov.br/ENETCONSULTA/frmDownloadDocumento.aspx?CodigoInstituicao=1&NumeroSequencialDocumento=160326).
Sistema: elegível, QUARTERLY v1, `DT_REFER` 2026-06-30. Marcações: quantidade_acoes_inferida.
Ações em circulação informadas: ON 711.833, PN 0, multiplicadas por 1000. Preços: ON 99.62, PN -.
Termos do EBIT: YTD 1.882.443.000,00; Anual ano anterior 3.348.114.000,00; YTD ano anterior 1.313.227.000,00.

| Item | CVM/B3 (script) | Sistema | Diferença |
|---|---:|---:|---:|
| EBIT LTM | 3.917.330.000,00 | 3.917.330.000,00 | 0,00 |
| Imobilizado (1.02.03) | 11.887.872.000,00 | 11.887.872.000,00 | 0,00 |
| Empréstimos CP (2.01.04) | 640.840.000,00 | 640.840.000,00 | 0,00 |
| Empréstimos LP (2.02.01) | 12.115.520.000,00 | 12.115.520.000,00 | 0,00 |
| Caixa (1.01.01) | 7.207.793.000,00 | 7.207.793.000,00 | 0,00 |
| Aplicações (1.01.02) | 3.966.733.000,00 | 3.966.733.000,00 | 0,00 |
| Valor de mercado | 70.912.803.460,00 | 70.912.803.460,00 | 0,00 |

## Linha de observação

### LAVV3 (26462693000128)

Documento: ITR v1, `DT_REFER` 2026-06-30, `DT_RECEB` 2026-08-05, escopo con. [Abrir no ENET](http://www.rad.cvm.gov.br/ENETCONSULTA/frmDownloadDocumento.aspx?CodigoInstituicao=1&NumeroSequencialDocumento=160187).
Sistema: elegível, QUARTERLY v1, `DT_REFER` 2026-06-30. Marcações: quantidade_acoes_suspeita.
Ações em circulação informadas: ON 1.954.343.520, PN 0, multiplicadas por 1. Preços: ON 7.49, PN -.
Termos do EBIT: YTD 193.952.000,00; Anual ano anterior 472.961.000,00; YTD ano anterior 228.759.000,00.

| Item | CVM/B3 (script) | Sistema | Diferença |
|---|---:|---:|---:|
| EBIT LTM | 438.154.000,00 | 438.154.000,00 | 0,00 |
| Imobilizado (1.02.03) | 55.311.000,00 | 55.311.000,00 | 0,00 |
| Empréstimos CP (2.01.04) | 188.503.000,00 | 188.503.000,00 | 0,00 |
| Empréstimos LP (2.02.01) | 1.283.027.000,00 | 1.283.027.000,00 | 0,00 |
| Caixa (1.01.01) | 192.713.000,00 | 192.713.000,00 | 0,00 |
| Aplicações (1.01.02) | 744.680.000,00 | 744.680.000,00 | 0,00 |
| Valor de mercado | 14.638.032.964,80 | 14.638.032.964,80 | 0,00 |

## Observações: saltos na quantidade de ações

Estas linhas não contam para a aprovação. Os números vêm dos ZIPs da CVM e estão em `real-proof.md`.

| Ticker | Ações na demonstração anterior | Ações na vigente ou seguinte | Observação |
|---|---:|---:|---|
| LAVV3 | 195.434.352 (1T26) | 1.954.343.520 (2T26) | Parece digitação ×10; preço de 14,26 para 11,48. Detalhe na tabela acima |
| JALL3 | 303.541.864 (DFP 31/03/26) | 3.035.418.640 (30/06/26) | Mesmo padrão ×10; preço de 3,57 para 2,21 |
| SAUD3 | 545.825.286 (1T26) | 2.924.199.731 (2T26 e 3T26) | ×5,4; sem marcação hoje, porque o 3T repete o 2T. Pode ser evento societário |

<!-- preenchimento do usuário: o script preserva o texto abaixo desta linha -->

## Valor de mercado publicado pela B3 (preenchido pelo usuário)

Limite: diferença menor que 1% em cada uma das 10 empresas (RNF-PRE-04, CHK-05).

**Como preencher:**

1. Acesse o site da B3: Market Data e Índices > Serviços de dados > Market Data > Consultas > Mercado à vista > "Valor de mercado das empresas listadas". Este caminho não foi testado por este script; se a página mudou, procure por esse título no site da B3.
2. Baixe a posição de 2026-10-30. Se a página só oferece fechamento de mês, use outubro de 2026 e confira se é a mesma data.
3. Na coluna "VM publicado pela B3 (usuário)", escreva o valor da empresa em reais, por exemplo `202.910.000.000,00`. A B3 publica por empresa, então KLBN11 é o total da Klabin. Se a planilha estiver em milhares, multiplique por 1.000.
4. Na raiz do repositório, rode `python3 -I .specs/features/e2-universo-indicadores/conferencia/calcula-diferencas.py`. Ele escreve a coluna "Diferença" e o resultado.

| Ticker | VM do sistema (R$) | VM publicado pela B3 (usuário) | Diferença | Data de referência |
|---|---:|---:|---:|---|
| WEGE3 | 202.910.323.856,76 |  |  | 2026-10-30 |
| PETR4 | 733.693.392.920,91 |  |  | 2026-10-30 |
| VALE3 | 252.568.139.320,00 |  |  | 2026-10-30 |
| ABEV3 | 225.610.807.000,00 |  |  | 2026-10-30 |
| SUZB3 | 61.829.475.241,08 |  |  | 2026-10-30 |
| RENT3 | 30.741.207.517,65 |  |  | 2026-10-30 |
| GGBR4 | 46.717.639.968,72 |  |  | 2026-10-30 |
| RADL3 | 26.612.721.527,14 |  |  | 2026-10-30 |
| KLBN11 | 21.325.635.604,23 |  |  | 2026-10-30 |
| EMBJ3 | 70.912.803.460,00 |  |  | 2026-10-30 |

**Resultado:** aguardando o preenchimento de WEGE3, PETR4, VALE3, ABEV3, SUZB3, RENT3, GGBR4, RADL3, KLBN11, EMBJ3.

## Documentos conferidos no ENET (usuário)

Escolha 2 ou 3 documentos pelos links acima e confira no próprio documento os valores da tabela da empresa (AD-008).

| Ticker | Documento | Conta conferida | Valor no ENET | Igual ao relatório? |
|---|---|---|---|---|
|  |  |  |  |  |
|  |  |  |  |  |
|  |  |  |  |  |
