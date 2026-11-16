# Fixtures

Amostras reduzidas de arquivos oficiais (RNF-QUA-03). Os testes usam só estes arquivos e nunca a rede. Todos os downloads são de 2026-10-30. As linhas são cópias byte a byte do original (Latin-1, CRLF, cabeçalho e todas as colunas), salvo onde esta página indica o contrário. `.gitattributes` impede o git de normalizar os bytes.

`architecture/` é outra coisa: projetos falsos que violam as regras do dependency-cruiser de propósito.

## `cvm/`: CVM Dados Abertos (`dados.cvm.gov.br`)

| Arquivo                   | Origem                                                   | Conteúdo                                                                                                                                                                                                                                           |
| ------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cad_cia_aberta.csv`      | `dados/CIA_ABERTA/CAD/DADOS/cad_cia_aberta.csv`          | WEG (`84.429.695/0001-11`, `BOLSA`); Aços Villares (`BOLSA`, `CANCELADA`); `12.528.708/0001-07` repetido em `BOLSA` e `BALCÃO ORGANIZADO`; `08.773.135/0001-00` com `TP_MERC` vazio                                                                |
| `fca_cia_aberta_2026.zip` | `dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_2026.zip` | Só `fca_cia_aberta_valor_mobiliario_2026.csv`: `WEGE3`; `BBAS3` (ver abaixo); `BRFS3` com `Data_Fim_Negociacao`; códigos `NÃO HÁ`, `N/A` e `0000`; `INBR32` (`BDRs`); JBS N.V. (`Certificados de depósito…`, sem código); uma debênture sem código |
| `itr_cia_aberta_2026.zip` | `dados/CIA_ABERTA/DOC/ITR/DADOS/itr_cia_aberta_2026.zip` | Índice, DRE, BPA e BPP (`con` e `ind`) e `composicao_capital` de WEG, BNDESPAR (2 versões no índice) e Vivara (linhas com `ESCALA_MOEDA = UNIDADE`)                                                                                                |
| `dfp_cia_aberta_2025.zip` | `dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2025.zip` | Os mesmos arquivos internos, de WEG e de `00.359.742/0001-08` (2 versões no índice)                                                                                                                                                                |

**Linha derivada no FCA.** O FCA real de 2026 traz só uma `Versao` por companhia, então não há como recortar uma companhia com várias versões. Para FCA-03, a linha `BBAS9` é uma cópia da linha real de `BBAS3` (`Versao = 3`) com `Versao = 2`, `ID_Documento = 0` e o código trocado. `BBAS9` não existe. É a única linha alterada em todas as fixtures.

**Versões antigas não têm linhas.** Nos arquivos reais, as versões anteriores de um documento aparecem só no índice. DRE, BPA, BPP e `composicao_capital` trazem só a maior versão.

## `b3/`: B3

| Arquivo                  | Origem                                                            | Conteúdo                                                                                                                                                                                                           |
| ------------------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `COTAHIST_D27102026.ZIP` | `bvmf.bmfbovespa.com.br/InstDados/SerHist/COTAHIST_D27102026.ZIP` | Registros `00` e `99`; todas as linhas com código `WEGE*` (lote padrão, fracionário e opções); `PETR4`, `VALE3`, `ITUB4`; `IBOV11` (`CODBDI = 02` com `FATCOT = 100`); uma linha `CODBDI = 14` com `FATCOT = 1000` |
| `ibov2025.csv`           | Portal da B3, "IBOV - 2025"                                       | Arquivo inteiro                                                                                                                                                                                                    |
| `ClassifSetorial.zip`    | Portal da B3, classificação setorial de 05/09/2025                | Arquivo inteiro, sem recorte                                                                                                                                                                                       |

O rodapé `99` do COTAHIST ficou como no original: informa 18.168 registros, embora o recorte tenha 329.

**Fora do doc 02.** `ibov2025.csv` e `ClassifSetorial.zip` vieram de uma busca feita uma única vez, à mão, para criar estas fixtures. O doc 02 define upload como modo padrão desses dois dados, e o sistema não baixa esses arquivos.

## `e2e/`: o percurso da carteira no E2E

Recorte das mesmas fontes oficiais, com nove empresas aptas no universo, para o E2E da carteira (`apps/e2e/tests/portfolio.e2e.ts`, WEB-07) ver um lote inteiro de 6 ações com os parâmetros padrão. Só o E2E usa estes arquivos; os testes de parser continuam em `cvm/` e `b3/`. As linhas são cópias byte a byte do original (Latin-1, CRLF, cabeçalho e todas as colunas), sem nenhuma linha alterada. Os zips têm as mesmas entradas internas, com os mesmos nomes, a mesma ordem e a mesma data do original.

As empresas: Localiza (`16.670.085/0001-55`, `RENT3` e `RENT4`), PRIO (`10.629.105/0001-68`), Ultrapar (`33.256.439/0001-39`), Suzano (`16.404.287/0001-55`), Rede D'Or (`06.047.087/0001-39`), Rumo (`02.387.241/0001-60`), Raia Drogasil (`61.585.865/0001-51`), TOTVS (`53.113.791/0001-22`) e Cury (`08.797.760/0001-83`).

| Arquivo                       | Origem                                                        | Download   | Conteúdo                                                                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cvm/cad_cia_aberta.csv`      | `dados/CIA_ABERTA/CAD/DADOS/cad_cia_aberta.csv`               | 2026-11-16 | Cabeçalho e todas as linhas das nove empresas (algumas têm duas)                                                                                                                          |
| `cvm/fca_cia_aberta_2026.zip` | `dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_2026.zip`      | 2026-11-16 | Só `fca_cia_aberta_valor_mobiliario_2026.csv`, com todas as linhas das nove empresas (ações e debêntures)                                                                                 |
| `cvm/itr_cia_aberta_2026.zip` | `dados/CIA_ABERTA/DOC/ITR/DADOS/itr_cia_aberta_2026.zip`      | 2026-11-16 | Índice, DRE, BPA e BPP (`con` e `ind`) e `composicao_capital`, com todas as linhas das nove empresas: 1º, 2º e 3º trimestres; o índice traz as 2 versões do 2º trimestre da Raia Drogasil |
| `cvm/dfp_cia_aberta_2025.zip` | `dados/CIA_ABERTA/DOC/DFP/DADOS/dfp_cia_aberta_2025.zip`      | 2026-11-16 | Os mesmos arquivos internos, com todas as linhas das nove empresas                                                                                                                        |
| `b3/COTAHIST_A2026.ZIP`       | `bvmf.bmfbovespa.com.br/InstDados/SerHist/COTAHIST_A2026.ZIP` | 2026-10-31 | Registros `00` e `99`; as linhas dos 47 pregões de 25/08/2026 a 30/10/2026 com os códigos do FCA das nove empresas, no lote padrão e no fracionário (`F`)                                 |

A classificação setorial é a de `b3/ClassifSetorial.zip`, que o E2E importa junto.

**Data-base.** O último pregão do recorte é 30/10/2026, e os 47 pregões cobrem a janela de liquidez padrão (42). Os ITRs do 3º trimestre chegaram à CVM entre 03/11 e 13/11/2026, depois da data-base: o cálculo os ignora (RNF-PRE-03) e usa o 2º trimestre, entregue em agosto. Nenhuma das nove empresas tem resultado recente em 30/10, então todas ficam aptas com os parâmetros padrão.

O rodapé `99` do COTAHIST ficou como no original e informa o total de registros do ano inteiro.

## `bcb/`: Banco Central (`api.bcb.gov.br`)

| Arquivo               | Origem                                                                                                                            | Conteúdo                       |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `sgs-12-2026-09.json` | `dados/serie/bcdata.sgs.12/dados?formato=json&dataInicial=01/09/2026&dataFinal=30/09/2026`, com `User-Agent: magic-formula/0.0.0` | Corpo da resposta, byte a byte |

O valor oficial da série SGS 4391 em setembro de 2026 é `1,08` (% no mês).
