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

## `bcb/`: Banco Central (`api.bcb.gov.br`)

| Arquivo               | Origem                                                                                                                            | Conteúdo                       |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `sgs-12-2026-09.json` | `dados/serie/bcdata.sgs.12/dados?formato=json&dataInicial=01/09/2026&dataFinal=30/09/2026`, com `User-Agent: magic-formula/0.0.0` | Corpo da resposta, byte a byte |

O valor oficial da série SGS 4391 em setembro de 2026 é `1,08` (% no mês).
